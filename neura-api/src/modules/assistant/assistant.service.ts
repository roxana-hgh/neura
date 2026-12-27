import { randomUUID } from "crypto";
import { AssistantBusyError, AssistantCancelledError, runAssistantTurn, runJsonCompletion } from "@/lib/groq";
import { prisma } from "@/lib/prisma";
import {
  buildTaskContext,
  buildHabitContext,
  buildUserProfile,
  buildWorkspaceContext,
} from "@/modules/assistant/assistant.context";
import {
  addMessage, createConversation, dataOf, findConversation, historyBefore, titleFrom, toClientMessage,
} from "@/modules/assistant/assistant.conversations";
import { createDraftSession, describeDraft } from "@/modules/assistant/assistant.drafts";
import { isMutating, runOperation } from "@/modules/assistant/assistant.operations";
import { findOpenDraft, wasJustRejected, operationsOf, toClientProposal } from "@/modules/assistant/assistant.proposals";
import { claimsDraft, isPlanning, NO_DRAFT, PLAN_GUIDANCE, plansWholePeriod, saysDone, TITLE_PROMPT, withCustomInstructions, QUICK_INSTRUCTIONS } from "@/modules/assistant/assistant.prompts";
import { pickSources, recordsIn, snapshotRecords, countNamed, withoutExcluded } from "@/modules/assistant/assistant.sources";
import { createToolbox, selectAreas } from "@/modules/assistant/assistant.toolbox";
import type { Activity, AppliedAction, Emit, MessageData } from "@/modules/assistant/assistant.types";
import { parseCapture } from "@/modules/capture/capture.service";
import { clip, localDateTime, type ToolContext } from "@/modules/assistant/tools/tool.utils";
import { isValidTimeZone } from "@/modules/reminders/reminders.utils";
import { dayKey } from "@/utils/date";
import { HttpError } from "@/utils/http-error";

export const REFERENCE_TYPES = ["task", "habit", "goal", "note", "reminder", "brainstorm"] as const;

export interface ClientClock {
  clientDate?: string;
  timeZone?: string;
}

interface PromptRequest extends ClientClock {
  mode: string;
  question?: string;
  references?: { id: string; title: string; type: (typeof REFERENCE_TYPES)[number] }[];
  /** UI language; the reply defaults to it (the user writing in another language still wins) */
  language?: "en" | "fa";
}

export interface RunRequest extends PromptRequest {
  question: string;
  /** Missing = a new conversation */
  conversationId?: string;
  /** The client's id for the user's message: sending it again retries instead of asking twice */
  messageId: string;
  /** Lets POST /runs/:id/cancel find this run */
  runId: string;
}

type Profile = Awaited<ReturnType<typeof buildUserProfile>>;

// Referenced items from the "/" picker — sanitized, ids are still ownership-checked in the tools
const safeReferences = (references: PromptRequest["references"] = []) =>
  references
    .filter((r) => r && /^[\w-]{1,40}$/.test(String(r.id)) && REFERENCE_TYPES.includes(r.type))
    .slice(0, 5);

/** The user's calendar day and zone come from the browser, so dates match what they see. */
export function toolContext(userId: string, { clientDate, timeZone }: ClientClock): ToolContext {
  const clientDay = /\d{4}-\d{2}-\d{2}/.exec(String(clientDate ?? ""))?.[0];
  return {
    userId,
    todayKey: clientDay ?? dayKey(new Date()),
    timeZone: isValidTimeZone(timeZone) ? timeZone : "UTC",
  };
}

async function readWorkspace({ userId, todayKey, timeZone }: ToolContext, excluded: ReadonlySet<string>) {
  const [tasks, habits, workspace] = await Promise.all([
    buildTaskContext(userId, todayKey),
    buildHabitContext(userId),
    buildWorkspaceContext(userId, todayKey, timeZone),
  ]);
  return withoutExcluded({ tasks, habits, workspace }, excluded);
}
type Workspace = Awaited<ReturnType<typeof readWorkspace>>;

function buildUserPrompt(
  ctx: ToolContext,
  profile: Profile,
  { mode, question, references, language }: PromptRequest,
  { tasks, habits, workspace }: Workspace,
  history: { role: string; content: string }[],
  draft: string,
) {
  const typed = question ?? "Summarize the user's tasks.";
  const instruction = QUICK_INSTRUCTIONS[mode] ?? (plansWholePeriod(mode, typed) && !draft ? `${typed}\n${PLAN_GUIDANCE}` : typed);
  const conversation = history.map((t) => `${t.role === "user" ? "User" : "Assistant"}: ${t.content}`).join("\n");

  // Only include fields that are actually set — never inject placeholder
  // strings like "unknown" into the prompt, the model can end up echoing them.
  const profileParts: string[] = [];
  if (profile?.name) profileParts.push(`name: ${profile.name}`);
  if (profile?.job) profileParts.push(`job: ${profile.job}`);
  if (profile?.age) profileParts.push(`age: ${profile.age}`);
  const intentions = profile?.intentions.map((i) => i.title.replace(/\s+/g, " ").slice(0, 120)) ?? [];

  const safeRefs = safeReferences(references).map(
    (r) => `- ${r.type} "${String(r.title).replace(/\s+/g, " ").slice(0, 120)}" id=${r.id}`,
  );
  const weekday = new Intl.DateTimeFormat("en-US", { weekday: "long", timeZone: ctx.timeZone }).format(new Date());

  return [
    `It is ${weekday}, ${localDateTime(new Date(), ctx.timeZone)} (${ctx.timeZone}).`,
    language === "fa" && "The user's app is in Persian: reply in Persian unless they write to you in another language.",
    profileParts.length ? `About the user — ${profileParts.join(", ")}` : "About the user: no profile info available.",
    intentions.length && `These days the user is focusing on (personal intentions, not tasks): ${intentions.join("; ")}`,
    `Task snapshot (JSON):\n${JSON.stringify(tasks)}`,
    `Habit snapshot (JSON):\n${JSON.stringify(habits)}`,
    `Everything else (JSON summary):\n${JSON.stringify(workspace)}`,
    safeRefs.length && `Referenced items (real ids, use them directly):\n${safeRefs.join("\n")}`,
    draft,
    conversation && `Conversation so far:\n${conversation}`,
    `Request: ${instruction}`,
  ]
    .filter(Boolean)
    .join("\n\n");
}

// ── Runs in progress ─────────────────────────────────────────────────────

// In memory, like the rate limits: one server instance
const running = new Map<string, { userId: string; messageId: string; controller: AbortController }>();

export function cancelRun(userId: string, runId: string) {
  const run = running.get(runId);
  if (!run || run.userId !== userId) return false;
  run.controller.abort();
  return true;
}

/** The user's message: stored once, however often it's sent. Returns the stored answer if there already is one. */
async function openTurn(userId: string, req: RunRequest) {
  const existing = await prisma.conversationMessage.findUnique({
    where: { id: req.messageId },
    include: { conversation: true },
  });
  if (existing) {
    if (existing.conversation.userId !== userId) throw new HttpError(409, "Send that again.");
    const answer = await prisma.conversationMessage.findFirst({
      where: { conversationId: existing.conversationId, role: "assistant", createdAt: { gt: existing.createdAt } },
      orderBy: { createdAt: "asc" },
    });
    if (answer && !dataOf(answer).error && !dataOf(answer).cancelled) return { conversation: existing.conversation, user: existing, answer, isNew: false };
    // a retry replaces the failed answer
    if (answer) await prisma.conversationMessage.delete({ where: { id: answer.id } });
    return { conversation: existing.conversation, user: existing, answer: null, isNew: false };
  }

  const conversation = req.conversationId
    ? await findConversation(userId, req.conversationId)
    : await createConversation(userId, req.question);
  const references = safeReferences(req.references);
  const user = await addMessage(conversation.id, {
    id: req.messageId,
    role: "user",
    content: req.question,
    data: { mode: req.mode, ...(references.length && { references }) },
  });
  return { conversation, user, answer: null, isNew: !req.conversationId };
}

const REORGANISE = /\b(move|change|update|re-?schedule|postpone|push|set|mark|rename)\b|منتقل|جابه|عوض|تغییر|عقب|بنداز/i;
const KIND_AREAS = { event: "events", reminder: "reminders", note: "notes", goal: "goals", idea: "brainstorms", shopping: "shopping" } as const;
const RESULT_LISTS = ["tasks", "habits", "goals", "notes", "reminders", "events", "items", "lists", "brainstorms", "shopping"];
const countIn = (result: any) => {
  const lists = RESULT_LISTS.map((k) => result?.[k]).filter(Array.isArray);
  return lists.length ? lists.reduce((n, l) => n + l.length, 0) : undefined;
};

/**
 * One assistant turn in a conversation. Every event it emits is something that really happened;
 * the turn is stored whether it succeeds, fails or is stopped.
 */
export async function runTurn(userId: string, req: RunRequest, emit: Emit) {
  if ([...running.values()].some((r) => r.messageId === req.messageId)) throw new HttpError(409, "Still working on that message.");
  const controller = new AbortController();
  running.set(req.runId, { userId, messageId: req.messageId, controller });
  try {
    await turn(userId, req, emit, controller.signal);
  } finally {
    running.delete(req.runId);
  }
}

async function turn(userId: string, req: RunRequest, emit: Emit, signal: AbortSignal) {
  const { conversation, user, answer, isNew } = await openTurn(userId, req);
  emit({ type: "start", conversation: { id: conversation.id, title: conversation.title } });
  const proposalOf = async (id?: string) => {
    const p = id ? await prisma.assistantProposal.findUnique({ where: { id } }) : null;
    return p && toClientProposal(p);
  };
  if (answer) return emit({ type: "done", message: toClientMessage(answer), proposal: await proposalOf(dataOf(answer).proposalId) });

  const ctx = toolContext(userId, req);
  const excluded = new Set(conversation.excludedIds);
  const activities: Activity[] = [];
  const actions: AppliedAction[] = [];
  const looked: ReturnType<typeof recordsIn> = [];

  const track = async <T>(key: string, work: () => Promise<T>, failed: (r: T) => boolean = () => false): Promise<T> => {
    const activity: Activity = { id: `a${activities.length + 1}`, key, status: "active" };
    activities.push(activity);
    emit({ type: "activity", activity: { ...activity } });
    try {
      const result = await work();
      activity.status = failed(result) ? "failed" : "done";
      activity.count = countIn(result);
      return result;
    } catch (err) {
      activity.status = "failed";
      throw err;
    } finally {
      emit({ type: "activity", activity: { ...activity } });
    }
  };

  emit({ type: "phase", phase: "understanding" });
  let known: ReturnType<typeof snapshotRecords> = [];
  let reply = "";
  let failure: MessageData["error"];
  let cancelled = false;

  const [profile, open, history] = await Promise.all([
    buildUserProfile(userId),
    findOpenDraft(conversation.id),
    historyBefore(conversation.id, user.createdAt),
  ]);
  const planning = isPlanning(req.mode, req.question);
  const draft = createDraftSession(ctx, open, {
    planning,
    fresh: req.mode !== "custom",
    mayComplete: saysDone(req.question),
  });
  if (!open && (await wasJustRejected(conversation.id, user.createdAt))) draft.requireApproval();

  // "I've drafted three blocks" with no draft: the user would look for a preview that isn't there
  const inventsDraft = (text: string) => planning && !open && !draft.hasDraft() && !actions.length && claimsDraft(text);

  try {
    const workspace = await track("read_workspace", () => readWorkspace(ctx, excluded));
    known = snapshotRecords({
      tasks: [...workspace.tasks.today, ...workspace.tasks.restOfWeek, ...workspace.tasks.overdue],
      habits: workspace.habits.habits,
      goals: workspace.workspace.goals,
      events: workspace.workspace.eventsNext7Days ?? [],
      reminders: workspace.workspace.reminders.next,
    });

    if (plansWholePeriod(req.mode, req.question)) draft.planAround([...workspace.tasks.overdue, ...workspace.tasks.today]);

    // "Move A to Friday and B to Monday": several records at once are reorganised in one preview
    if (REORGANISE.test(req.question) && countNamed(req.question, known) > 1) draft.requireApproval();

    // Recent turns count, so a follow-up like "yes, do it" keeps the tools it's about
    const recentText = [...history.slice(-2).map((t) => t.content), req.question].join("\n");
    const areas = selectAreas(req.mode, recentText, safeReferences(req.references).map((r) => r.type));
    if (open) operationsOf(open).forEach((o) => o.kind in KIND_AREAS && areas.add(KIND_AREAS[o.kind as keyof typeof KIND_AREAS]));
    const toolbox = createToolbox(ctx, areas);

    reply = await runAssistantTurn({
      systemPrompt: withCustomInstructions(profile?.assistantInstructions),
      userPrompt: buildUserPrompt(ctx, profile, req, workspace, history, open ? describeDraft(open) : ""),
      getTools: () => [...toolbox.getTools(), ...draft.tools()],
      signal,
      onRound: (round) => round > 0 && emit({ type: "phase", phase: "planning" }),
      finishedReply: draft.reply,
      objection: (text) => (inventsDraft(text) ? NO_DRAFT : null),
      executeTool: async (name, args) => {
        if (name === "load_tools") return toolbox.execute(name, args);
        if (draft.handles(name) || draft.mustHold(name, args)) {
          emit({ type: "phase", phase: "planning" });
          return track(name === "revise_draft" ? "revise_draft" : "propose_changes", () => draft.execute(name, args), (r) => "error" in r);
        }
        if (isMutating(name)) {
          emit({ type: "phase", phase: "executing" });
          const action = await track(name, () => runOperation(ctx, name, args), (a) => !!a.result?.error);
          actions.push(action);
          return action.result;
        }
        emit({ type: "phase", phase: "retrieving_context" });
        const result = withoutExcluded(await track(name, () => toolbox.execute(name, args), (r) => !!r?.error), excluded);
        looked.push(...recordsIn(name, result));
        return result;
      },
    });
    if (!reply) reply = draft.reply() ?? "";
    if (inventsDraft(reply)) reply = "";
    if (!reply && !draft.hasDraft() && !actions.length) failure = "failed";
  } catch (err) {
    if (err instanceof AssistantCancelledError) cancelled = true;
    else {
      failure = err instanceof AssistantBusyError ? "busy" : "failed";
      if (failure === "failed") console.error("Assistant error:", err);
    }
  }

  // Work that was finished before a failure is kept and reported, without calling the turn a success
  const applied = actions.filter((a) => !a.result?.error);
  const interrupted = !!failure && (applied.length > 0 || draft.hasDraft());
  // stopping also drops a draft that wasn't finished
  const proposal = cancelled ? null : await draft.save(conversation.id).catch((err) => {
    console.error("[assistant] saving the draft failed:", err);
    failure = "failed";
    return null;
  });

  const kept = failure && !interrupted;
  const data: MessageData = {
    activities: activities.map((a) => (a.status === "active" ? { ...a, status: "failed" as const } : a)),
    ...(actions.length && { actions }),
    ...(proposal && { proposalId: proposal.id }),
    ...(!cancelled && draft.refused().length && { refused: draft.refused() }),
    ...(kept && { error: failure }),
    ...(interrupted && { interrupted: true }),
    ...(cancelled && { cancelled: true }),
  };
  if (!kept && !cancelled) {
    const operations = proposal ? operationsOf(proposal) : [];
    data.sources = pickSources({ looked, known, reply, operations, referenced: safeReferences(req.references) });
  }

  // the conversation can be deleted while its answer is on the way
  if (!(await prisma.conversation.findUnique({ where: { id: conversation.id }, select: { id: true } }))) return;
  const message = toClientMessage(await addMessage(conversation.id, { role: "assistant", content: reply, data }));
  if (kept) return emit({ type: "error", error: failure!, message });
  emit({ type: "done", message, proposal: proposal && toClientProposal(proposal) });

  if (isNew && !cancelled) {
    const title = await nameConversation(req.question, reply, req.language).catch(() => null);
    if (title) {
      const { count } = await prisma.conversation.updateMany({ where: { id: conversation.id }, data: { title } });
      if (count) emit({ type: "title", id: conversation.id, title });
    }
  }
}

async function nameConversation(question: string, reply: string, language?: string) {
  const out: any = await runJsonCompletion({
    systemPrompt: TITLE_PROMPT,
    userPrompt: `${language === "fa" ? "UI language: Persian\n" : ""}User: ${clip(question, 300)}\nAssistant: ${clip(reply, 200)}`,
    maxTokens: 250,
    groqOnly: true,
  });
  return typeof out?.title === "string" && out.title.trim() ? titleFrom(out.title.replace(/["“”]/g, "")) : null;
}

// ── Quick capture inside the chat ────────────────────────────────────────

/** Sorts a note-to-self into cards to check. `ask: true` = it was a question; nothing is stored then. */
export async function captureInChat(
  userId: string,
  { conversationId, messageId, text, clientDate, language }: { conversationId?: string; messageId: string; text: string; clientDate: string; language?: "en" | "fa" },
) {
  if (conversationId) await findConversation(userId, conversationId);
  if (await prisma.conversationMessage.findUnique({ where: { id: messageId }, select: { id: true } })) throw new HttpError(409, "Already captured.");
  const parsed = await parseCapture(userId, { text, clientDate, language });
  if (parsed.ask) return { ask: true as const };
  // the cards are edited one by one, by key
  const items = parsed.items.map((item: object) => ({ ...item, key: randomUUID() }));
  const id = conversationId ?? (await createConversation(userId, text)).id;
  await addMessage(id, { id: messageId, role: "user", content: text, data: { mode: "capture" } });
  await addMessage(id, { role: "assistant", content: "", data: { capture: { status: "review", items } } });
  return { ask: false as const, conversationId: id };
}

