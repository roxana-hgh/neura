import type { AssistantProposal } from "@prisma/client";
import {
  draftOperation, editOperation, isMutating, markOverlaps, needsApproval, NoChangeError, OPERATIONS, PastTimeError, reorganisedRecord,
} from "@/modules/assistant/assistant.operations";
import { createProposal, operationsOf, saveProposal } from "@/modules/assistant/assistant.proposals";
import type { Operation, Refusal, ToolContext } from "@/modules/assistant/assistant.types";
import { clip } from "@/modules/assistant/tools/tool.utils";
import { HttpError } from "@/utils/http-error";
import { PRIORITIES } from "@/utils/validate";

/**
 * The approval gate of one assistant turn. The model proposes with `propose_changes` / `revise_draft`;
 * a risky tool it calls directly is caught here and becomes a proposal too. The rules are code, not
 * prompt text, so the model can't talk its way past them.
 */

const MAX_OPERATIONS = 20;
const NOT_DONE = "left out: a plan can't mark a task as done, the user didn't say it's finished";

const TOOLS = [
  "create_task", "update_task", "delete_task", "create_event", "update_event", "delete_event",
  "create_reminder", "update_reminder", "delete_reminder", "create_note", "add_brainstorm", "create_habit",
];

const FIELDS = {
  title: { type: "string" },
  date: { type: "string", description: "yyyy-MM-dd (due date for tasks)" },
  time: { type: "string", description: "HH:mm start (for a task: its deadline, only if the user gave one)" },
  endTime: { type: "string", description: "events" },
  priority: { type: "string", enum: PRIORITIES },
  completed: { type: "boolean" },
  content: { type: "string", description: "description, or note / idea text" },
};
const OPERATION = {
  type: "object",
  properties: { tool: { type: "string", enum: TOOLS }, id: { type: "string", description: "Real record id, for update / delete." }, ...FIELDS },
  required: ["tool"],
};
const message = { type: "string", description: "Your reply to the user, 1-3 sentences, only about changes that are in this draft. Nothing is saved yet: write \"I've drafted…\", never \"added\" or \"done\". Don't repeat the list, it's shown." };

const PROPOSE = {
  name: "propose_changes",
  description:
    "Show changes as a preview the user approves, edits or rejects. Nothing is saved until they do. Use for any plan or schedule, for changing or deleting several records, and for items you came up with. Put every change in one call. In a schedule, each block of time is a create_event named after its task; a task's own time is only a deadline. With an open draft it adds to it; replace: true starts over.",
  parameters: {
    type: "object",
    properties: { title: { type: "string", description: "Short, e.g. Plan for today." }, message, operations: { type: "array", items: OPERATION }, replace: { type: "boolean" } },
    required: ["title", "message", "operations"],
  },
};
const REVISE = {
  name: "revise_draft",
  description: "Change the open draft in place: edit operations by their op id, remove some, or add new ones. Everything else stays.",
  parameters: {
    type: "object",
    properties: {
      message,
      change: { type: "array", items: { type: "object", properties: { op: { type: "string" }, ...FIELDS }, required: ["op"] } },
      remove: { type: "array", items: { type: "string" } },
      add: { type: "array", items: OPERATION },
    },
    required: ["message"],
  },
};

/** Extra arguments the tools take that models add on their own; anything else is dropped. */
const ALSO = ["location", "description", "remindMinutes", "repeat", "interval", "weekdays", "repeatUntil", "listId", "durationDays", "subtasks", "endDate"];
const KNOWN = new Set([...Object.keys(FIELDS), ...ALSO]);

/** The flat fields above → the tool's own argument names. */
function toArgs(tool: string, raw: any): Record<string, any> {
  const { kind, idArg } = OPERATIONS[tool];
  const { id, content, date, startTime, time = startTime, ...rest } = { ...raw, ...(raw.args && typeof raw.args === "object" ? raw.args : {}) };
  const out: Record<string, any> = Object.fromEntries(Object.entries(rest).filter(([k]) => KNOWN.has(k)));
  if (idArg && id !== undefined) out[idArg] = id;
  if (date !== undefined) out[kind === "task" ? "dueDate" : "date"] = date;
  if (time !== undefined) out[kind === "task" ? "dueTime" : "time"] = time;
  if (content !== undefined) out[kind === "note" || kind === "idea" ? "content" : "description"] = content;
  if (kind === "idea" && !out.content) out.content = out.title;
  if (kind === "idea") delete out.title;
  if (kind !== "task") { delete out.priority; delete out.completed; }
  if (kind !== "event") { delete out.endTime; delete out.location; }
  return out;
}

interface DraftOptions {
  /** The user asked for a plan: everything is proposed */
  planning: boolean;
  /** A quick action: it starts a new draft rather than adding to the open one */
  fresh: boolean;
  /** The user said something is finished; otherwise a plan can't tick tasks off */
  mayComplete: boolean;
}

export function createDraftSession(ctx: ToolContext, open: AssistantProposal | null, { planning: startsPlanning, fresh, mayComplete }: DraftOptions) {
  let planning = startsPlanning;
  let ops: Operation[] = [];
  let title: string | null = null;
  let reply: string | null = null;
  /** The open draft is being changed, rather than a new proposal made */
  let revising = false;
  let overlapsReported = false;
  /** Open tasks a plan shouldn't silently skip; asked about once */
  let expected: { id: string; title: string }[] = [];
  const reorganised = new Set<string>();
  /** What the latest attempt couldn't prepare; a later clean one clears it */
  let refused: Refusal[] = [];

  /** Notes a refused change for the user, and words it for the model. */
  function refuse(title: string | undefined, tool: string, err: unknown) {
    if (!(err instanceof HttpError)) throw err;
    const entry: Refusal = { ...(title && { title: clip(title, 80) }), reason: err instanceof PastTimeError ? "past" : "invalid" };
    const known = refused.some((r) => r.title === entry.title && r.reason === entry.reason);
    if (!known && !(err instanceof NoChangeError)) refused.push(entry);
    return `${title ?? tool}: ${err.message}`;
  }

  const nextId = () => `op${Math.max(0, ...ops.map((o) => Number(o.id.slice(2)) || 0)) + 1}`;

  /** Adds an operation; a second change to the same record joins the first. */
  async function add(tool: string, args: any) {
    const { idArg } = OPERATIONS[tool] ?? {};
    const twin = ops.find((o) => o.status === "draft" && o.tool === tool && (idArg ? o.args[idArg] === args[idArg] : o.title === args.title && o.args.date === args.date));
    if (!twin && ops.length >= MAX_OPERATIONS) throw new HttpError(400, `At most ${MAX_OPERATIONS} changes in one proposal`);
    const op = await draftOperation(ctx, twin?.id ?? nextId(), tool, twin ? { ...twin.args, ...args } : args);
    ops = twin ? ops.map((o) => (o === twin ? op : o)) : [...ops, op];
    return op;
  }

  // planning a task is not doing it
  const ticksOff = (tool: string, args: any) => startsPlanning && !mayComplete && args.completed === true && ["update_task", "bulk_update_tasks"].includes(tool);

  async function addAll(list: unknown): Promise<string[]> {
    const problems: string[] = [];
    for (const item of Array.isArray(list) ? list : []) {
      const tool = String((item as any)?.tool);
      try {
        if (!TOOLS.includes(tool)) throw new HttpError(400, `Unknown tool ${tool}`);
        const args = toArgs(tool, item);
        if (ticksOff(tool, args)) {
          // the user never asked for it, so only the model hears about it
          problems.push(`${args.title ?? tool}: ${NOT_DONE}`);
          continue;
        }
        await add(tool, args);
      } catch (err) {
        problems.push(refuse((item as any)?.title && String((item as any).title), tool, err));
      }
    }
    return problems;
  }

  /** The user's own tasks, when a plan has none of them. */
  function skippedTasks() {
    const covered = (t: { id: string; title: string }) =>
      ops.some((o) => o.args.taskId === t.id || String(o.args.title ?? "").toLowerCase().includes(t.title.toLowerCase()));
    const skipped = expected.some(covered) ? [] : expected.slice(0, 5).map((t) => t.title);
    expected = [];
    return skipped;
  }

  const listed = () => ops.filter((o) => o.status === "draft").map((o) => ({ op: o.id, tool: o.tool, title: o.args.title ?? o.title }));

  /** Problems go back to the model once more; a clean draft ends the turn with its message. */
  async function settle(problems: string[], text: unknown) {
    await markOverlaps(ctx, ops);
    // models like to repeat what's already in the calendar: same title, same start
    const repeated = (o: Operation) => o.status === "draft" && o.tool === "create_event"
      && !!o.overlaps?.some((c) => c.time === o.args.time && c.title.trim().toLowerCase() === String(o.args.title).trim().toLowerCase());
    if (ops.some(repeated)) {
      ops = ops.filter((o) => !repeated(o));
      await markOverlaps(ctx, ops);
    }
    const clashes = ops.filter((o) => o.status === "draft" && o.overlaps?.length)
      .map((o) => `${o.id} "${o.args.title ?? o.title}" overlaps ${o.overlaps!.map((c) => `"${c.title}" ${c.time}-${c.endTime}`).join(", ")}`);
    const skipped = skippedTasks();
    if (problems.length || skipped.length || (clashes.length && !overlapsReported)) {
      overlapsReported = true;
      return {
        draft: listed(), saved: false, problems, clashes,
        ...(skipped.length && { openTasksNotInPlan: skipped, about: "Add time blocks for the ones that matter most with revise_draft, or say in the message why they don't fit." }),
        next: "Fix these with revise_draft (move the time, use a real id, or remove). If a clash is intended, call revise_draft with only a message.",
      };
    }
    reply = typeof text === "string" && text.trim() ? text.trim() : null;
    return { draft: listed(), saved: false, status: "The user now sees the preview and decides." };
  }

  async function propose(args: any) {
    title = clip(String(args.title ?? "").trim(), 80) || null;
    // changed in place, unless part of the open draft was already carried out
    revising = !!open && operationsOf(open).every((o) => o.status === "draft");
    // a small addition must not wipe the plan; a second call in the same turn starts over
    const keep = revising && !fresh && args.replace !== true;
    ops = keep ? operationsOf(open!).map((o) => ({ ...o })) : [];
    if (keep) title = null;
    refused = [];
    const problems = await addAll(args.operations);
    if (!(Array.isArray(args.operations) && args.operations.length)) throw new HttpError(400, "operations is empty. If nothing needs changing, just answer in words");
    return settle(problems, args.message);
  }

  async function revise(args: any) {
    if (!ops.length && open) {
      ops = operationsOf(open).map((o) => ({ ...o }));
      revising = true;
    }
    refused = [];
    const problems: string[] = [];
    for (const change of Array.isArray(args.change) ? args.change : []) {
      const op = ops.find((o) => o.id === change?.op && o.status === "draft");
      try {
        if (!op) throw new HttpError(400, "no such draft operation");
        const next = await editOperation(ctx, op, toArgs(op.tool, change));
        ops = ops.map((o) => (o === op ? next : o));
      } catch (err) {
        problems.push(refuse(op?.title ?? (change?.title && String(change.title)), String(change?.op), err));
      }
    }
    const remove = new Set(Array.isArray(args.remove) ? args.remove : []);
    ops = ops.filter((o) => !(remove.has(o.id) && o.status === "draft"));
    problems.push(...(await addAll(args.add)));
    return settle(problems, args.message);
  }

  /** A direct tool call that may not run now: it becomes part of a proposal. */
  async function hold(tool: string, args: any) {
    const before = ops.length;
    if (ticksOff(tool, args)) throw new HttpError(400, NOT_DONE);
    if (tool === "bulk_update_tasks") {
      const { taskIds, ...change } = args;
      if (!Array.isArray(taskIds) || !taskIds.length) throw new HttpError(400, "taskIds is required");
      for (const taskId of taskIds) {
        await add("update_task", { ...change, taskId }).catch((err) => {
          // some of them may already be the way the user wants
          if (!(err instanceof HttpError) || taskIds.length === 1) throw err;
        });
      }
      if (ops.length === before) throw new HttpError(400, "Nothing would change");
    } else {
      await add(tool, args);
    }
    await markOverlaps(ctx, ops);
    return {
      draft: listed(), saved: false,
      status: "NOT done. It needs the user's approval, and the preview with the Approve button is shown to them. Don't ask again in words and don't say it's done.",
    };
  }

  return {
    tools: () => [{ functionDeclarations: [PROPOSE, ...(open || ops.length ? [REVISE] : [])] }],

    handles: (name: string) => name === "propose_changes" || name === "revise_draft",

    /** From here on every change is proposed, not made. */
    requireApproval: () => { planning = true; },

    /** The tasks a plan for this request should deal with. */
    planAround: (tasks: { id: string; title: string }[]) => { if (startsPlanning && !open) expected = tasks; },

    /** Whether this call has to wait for approval instead of running. */
    mustHold(tool: string, args: any): boolean {
      if (!isMutating(tool)) return false;
      if (planning || needsApproval(tool, args)) return true;
      const record = reorganisedRecord(tool, args);
      if (!record) return false;
      reorganised.add(record);
      return reorganised.size > 1;
    },

    async execute(name: string, args: any) {
      try {
        if (name === "propose_changes") return await propose(args);
        if (name === "revise_draft") return await revise(args);
        return await hold(name, args);
      } catch (err) {
        if (err instanceof HttpError) return { error: err.message, saved: false };
        throw err;
      }
    },

    /** The model's reply, once the draft is settled: no need for another round. */
    reply: () => reply,
    hasDraft: () => ops.some((o) => o.status === "draft"),
    operations: () => ops,
    /** Asked for but not in the draft, so the user hears it even if the model says otherwise. */
    refused: () => refused,

    /** Stores the draft, in place when it revises the open one. */
    async save(conversationId: string) {
      const touched = revising || ops.length > 0;
      if (!touched) return null;
      if (revising && open) return saveProposal(open, ops.length ? ops : operationsOf(open).map((o) => ({ ...o, status: "rejected" as const })), title ? { title } : {});
      const name = title ?? clip(ops.length === 1 ? ops[0].title : `${ops[0].title} +${ops.length - 1}`, 80);
      return createProposal(conversationId, name, null, ops);
    },
  };
}
export type DraftSession = ReturnType<typeof createDraftSession>;

/** The open draft as the model sees it: op ids and values, so it can revise it. */
export const describeDraft = (p: AssistantProposal) =>
  `Open draft "${p.title}" (waiting for approval, NOT saved). Change it with revise_draft:\n${JSON.stringify(
    operationsOf(p).filter((o) => o.status === "draft").map((o) => ({ op: o.id, tool: o.tool, title: o.title, ...o.args, description: undefined })),
  )}`;
