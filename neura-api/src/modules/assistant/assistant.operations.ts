import { addDays, addMinutes, format, parseISO } from "date-fns";
import { prisma } from "@/lib/prisma";
import { listOccurrences } from "@/modules/events/events.service";
import { createToolbox } from "@/modules/assistant/assistant.toolbox";
import { localMoment } from "@/modules/assistant/tools/reminder.tools";
import { clip, dayArg, localDateTime, requiredText, type ToolContext } from "@/modules/assistant/tools/tool.utils";
import type { AppliedAction, ItemKind, Operation, Undo } from "@/modules/assistant/assistant.types";
import { PRIORITIES, timeOfDay } from "@/utils/validate";
import { HttpError, notFound } from "@/utils/http-error";
import { zonedTime } from "@/modules/reminders/reminders.utils";

/**
 * What a data-changing tool call means: which record it touches, how risky it is, what it changes,
 * how to run it safely and how to take it back. Direct changes and approved proposals both run
 * through `runOperation`.
 */

type Action = Operation["action"];
interface ToolMeta {
  kind: ItemKind;
  action: Action;
  /** Argument holding the record's id (update / delete) */
  idArg?: string;
}
const meta = (kind: ItemKind, action: Action, idArg?: string): ToolMeta => ({ kind, action, idArg });

export const OPERATIONS: Record<string, ToolMeta> = {
  create_task: meta("task", "create"),
  update_task: meta("task", "update", "taskId"),
  delete_task: meta("task", "delete", "taskId"),
  add_subtasks: meta("task", "update", "taskId"),
  update_subtask: meta("task", "update", "taskId"),
  bulk_update_tasks: meta("task", "update"),
  create_task_list: meta("list", "create"),
  create_habit: meta("habit", "create"),
  update_habit: meta("habit", "update", "habitId"),
  delete_habit: meta("habit", "delete", "habitId"),
  log_habit_completion: meta("habit", "update", "habitId"),
  create_goal: meta("goal", "create"),
  update_goal: meta("goal", "update", "goalId"),
  log_goal_progress: meta("goal", "update", "goalId"),
  add_goal_note: meta("goal", "update", "goalId"),
  set_goal_status: meta("goal", "update", "goalId"),
  add_goal_tasks: meta("goal", "update", "goalId"),
  link_to_goal: meta("goal", "update", "goalId"),
  delete_goal: meta("goal", "delete", "goalId"),
  create_reminder: meta("reminder", "create"),
  update_reminder: meta("reminder", "update", "reminderId"),
  reminder_action: meta("reminder", "update", "reminderId"),
  delete_reminder: meta("reminder", "delete", "reminderId"),
  create_event: meta("event", "create"),
  update_event: meta("event", "update", "eventId"),
  delete_event: meta("event", "delete", "eventId"),
  add_brainstorm: meta("idea", "create"),
  update_brainstorm: meta("idea", "update", "brainstormId"),
  sort_brainstorm: meta("idea", "update", "brainstormId"),
  delete_brainstorm: meta("idea", "delete", "brainstormId"),
  add_shopping_items: meta("shopping", "create"),
  update_shopping_item: meta("shopping", "update", "itemId"),
  delete_shopping_item: meta("shopping", "delete", "itemId"),
  create_note: meta("note", "create"),
  update_note: meta("note", "update", "noteId"),
  delete_note: meta("note", "delete", "noteId"),
  log_focus_session: meta("focus", "create"),
};

/** Tools that change data. Everything else only reads. */
export const isMutating = (tool: string) => tool in OPERATIONS;

/** Edits to the record's own fields; ticking something off or adding to it doesn't count as reorganising. */
const REORGANISING = new Set(["update_task", "update_event", "update_reminder", "update_habit", "update_goal"]);

/** Always needs the user's approval, however it was asked for. */
export function needsApproval(tool: string, args: any): boolean {
  if (OPERATIONS[tool]?.action === "delete" || tool === "bulk_update_tasks") return true;
  if (tool === "update_subtask") return !!args.delete;
  if (tool === "set_goal_status") return ["completed", "cancelled"].includes(args.status) || args.archived === true;
  if (tool === "update_note") return args.replaceContent !== undefined;
  if (tool === "reminder_action") return args.action === "stop";
  return false;
}

/** The record a call reorganises: several different ones in a turn need approval. */
export const reorganisedRecord = (tool: string, args: any): string | null =>
  REORGANISING.has(tool) ? String(args[OPERATIONS[tool].idArg!] ?? "") : null;

// ── Records ──────────────────────────────────────────────────────────────

interface Snapshot {
  title: string;
  updatedAt?: Date;
  /** Values under the names the tools' arguments use */
  values: Record<string, any>;
  /** Restoring it wouldn't bring back everything (repeat rule handed on, children…) */
  extra?: number;
}

const day = (d: Date | null) => d?.toISOString().slice(0, 10) ?? null;

/** Loads a record the user owns, or null. */
async function snapshot(kind: ItemKind, id: string, userId: string): Promise<Snapshot | null> {
  if (typeof id !== "string" || !id) return null;
  const where = { id, userId };
  switch (kind) {
    case "task": {
      const t = await prisma.task.findFirst({ where, include: { list: { select: { name: true } }, _count: { select: { subtasks: true } } } });
      return t && {
        title: t.title, updatedAt: t.updatedAt, extra: t._count.subtasks,
        values: {
          title: t.title, description: t.description, priority: t.priority, dueDate: day(t.dueDate), dueTime: t.dueTime,
          listId: t.listId, completed: t.completed, repeat: t.repeat,
        },
      };
    }
    case "event": {
      const e = await prisma.event.findFirst({ where });
      if (!e) return null;
      const [date, time] = localDateTime(e.startAt, e.timeZone).split(" ");
      // all-day events end at the midnight after their last day
      const [endDate, endTime] = localDateTime(e.allDay ? new Date(e.endAt.getTime() - 1) : e.endAt, e.timeZone).split(" ");
      return {
        title: e.title, updatedAt: e.updatedAt,
        values: {
          title: e.title, description: e.description, location: e.location, date, time: e.allDay ? null : time,
          endDate, endTime: e.allDay ? null : endTime, remindMinutes: e.remindMinutes, repeat: e.repeat,
        },
      };
    }
    case "reminder": {
      const r = await prisma.reminder.findFirst({ where });
      if (!r) return null;
      const [date, time] = localDateTime(r.scheduledAt, r.timeZone).split(" ");
      return { title: r.title, updatedAt: r.updatedAt, values: { title: r.title, description: r.description, date, time, repeat: r.repeat, status: r.status } };
    }
    case "habit": {
      const h = await prisma.habit.findFirst({ where, include: { _count: { select: { entries: true } } } });
      return h && { title: h.title, updatedAt: h.updatedAt, extra: h._count.entries, values: { title: h.title, color: h.color, durationDays: h.durationDays } };
    }
    case "goal": {
      const g = await prisma.goal.findFirst({ where });
      return g && { title: g.title, updatedAt: g.updatedAt, values: { title: g.title, status: g.status, end_date: day(g.endDate), start_date: day(g.startDate), description: g.description, target_value: g.targetValue } };
    }
    case "note": {
      const n = await prisma.note.findFirst({ where });
      return n && { title: n.title, updatedAt: n.updatedAt, values: { title: n.title } };
    }
    case "idea": {
      const b = await prisma.brainstorm.findFirst({ where });
      return b && { title: clip(b.content.split("\n")[0], 80), updatedAt: b.updatedAt, values: { content: b.content } };
    }
    case "shopping": {
      const i = await prisma.shoppingItem.findFirst({ where });
      return i && { title: i.name, updatedAt: i.updatedAt, values: { name: i.name, quantity: i.quantity, unit: i.unit, checked: i.checked } };
    }
    default:
      return null;
  }
}

/** The record already is the way it was asked to be. */
export class NoChangeError extends HttpError {}

// ── Preparing ────────────────────────────────────────────────────────────

const DATE_ARGS = ["dueDate", "date", "endDate", "repeatUntil", "start_date", "end_date"];
const TIME_ARGS = ["dueTime", "time", "endTime"];

const NEEDS_TITLE = new Set(["create_task", "create_event", "create_reminder", "create_note", "create_habit", "create_goal"]);

const isEmpty = (v: unknown) => v === undefined || v === null || v === "";
const same = (a: unknown, b: unknown) => (isEmpty(a) && isEmpty(b)) || JSON.stringify(a) === JSON.stringify(b);

/** Checked, normalised arguments. Throws 400 with a message the model (or the user) can act on. */
function cleanArgs(tool: string, raw: Record<string, any>, before?: Record<string, any>) {
  const { action, idArg } = OPERATIONS[tool];
  const args: Record<string, any> = {};
  for (const [key, value] of Object.entries(raw ?? {})) {
    if (value === undefined || value === null) continue;
    if (value === "" && action === "create") continue;
    let v = typeof value === "string" ? value.trim() : value;
    if (v !== "" && DATE_ARGS.includes(key)) {
      v = dayArg(v, key);
      if (Number.isNaN(Date.parse(v))) throw new HttpError(400, `${key} is not a real date`);
    }
    if (v !== "" && TIME_ARGS.includes(key)) {
      v = String(v).slice(0, 5).padStart(5, "0");
      if (!timeOfDay.safeParse(v).success) throw new HttpError(400, `${key} must be HH:mm`);
    }
    if (key === "priority" && !PRIORITIES.includes(v)) throw new HttpError(400, "priority must be low, medium or high");
    if (key === "title") v = requiredText(v, "title", 200);
    // an update only holds what really changes
    if (action === "update" && key !== idArg && before && key in before && same(v, before[key])) continue;
    args[key] = v;
  }

  if (NEEDS_TITLE.has(tool)) requiredText(args.title, "title", 200);
  if (tool === "create_event" || tool === "create_reminder") dayArg(args.date, "date");
  if (tool === "create_event" && args.endTime && !args.time) throw new HttpError(400, "time (HH:mm start) is missing");
  if (tool === "create_note") requiredText(args.content, "content", 8000);
  if (tool === "add_brainstorm" || tool === "update_brainstorm") requiredText(args.content, "content", 5000);
  if (action === "update" && Object.keys(args).every((k) => k === idArg)) throw new NoChangeError(400, "Nothing would change");
  return args;
}
/** Records are the user's; ids inside the arguments get their names for the preview. */
async function labelsFor(args: Record<string, any>, userId: string) {
  const labels: Record<string, string> = {};
  if (args.listId && !args.itemId) {
    const list = await prisma.taskList.findFirst({ where: { id: args.listId, userId }, select: { name: true } });
    if (!list) throw notFound("List not found");
    labels.listId = list.name;
  }
  return Object.keys(labels).length ? labels : undefined;
}

/** A one-hour block unless an end was given, so the preview shows what will really be saved. */
function withEventEnd(args: Record<string, any>) {
  if (!args.time || args.endTime) return args;
  const end = format(addMinutes(parseISO(`2000-01-01T${args.time}`), 60), "HH:mm");
  return { ...args, endTime: end };
}

/** The proposed time has already gone by. */
export class PastTimeError extends HttpError {}

/** Turns a tool call into a checked draft operation. Nothing is saved. */
export async function draftOperation(ctx: ToolContext, id: string, tool: string, raw: Record<string, any>): Promise<Operation> {
  const info = OPERATIONS[tool];
  if (!info || tool === "bulk_update_tasks") throw new HttpError(400, `${tool} can't be proposed`);

  const record = info.idArg ? await snapshot(info.kind, raw[info.idArg], ctx.userId) : null;
  if (info.idArg && !record) throw notFound(`No ${info.kind} with that ${info.idArg}. Look it up first`);

  let args = cleanArgs(tool, raw, record?.values);
  if (tool === "create_event") args = withEventEnd(args);
  if (tool === "create_event" || tool === "create_reminder") {
    const at = args.time ? localMoment(args.date, args.time, ctx.timeZone) : null;
    if (at ? at.getTime() <= Date.now() : args.date < ctx.todayKey) {
      throw new PastTimeError(400, `"${args.title}" would start in the past; it is ${localDateTime(new Date(), ctx.timeZone)} now. Use a later time or the next day, and say so`);
    }
  }

  return {
    id,
    tool,
    args,
    kind: info.kind,
    action: info.action,
    title: record?.title ?? args.title ?? args.name ?? args.listName ?? clip(String(args.content ?? "").split("\n")[0], 80),
    ...(record && { before: record.values }),
    labels: await labelsFor(args, ctx.userId),
    status: "draft",
  };
}

/** Where a timed event operation sits, or null (all-day, no time, not an event). */
function slotOf(op: Operation) {
  if (op.kind !== "event" || op.action === "delete") return null;
  const v = { ...op.before, ...op.args };
  if (!v.date || !v.time) return null;
  // moving only the start keeps the length
  if (op.action === "update" && op.args.time && !op.args.endTime && op.before?.time && op.before.endTime) {
    const minutes = (Date.parse(`2000-01-01T${op.before.endTime}Z`) - Date.parse(`2000-01-01T${op.before.time}Z`)) / 60_000;
    v.endTime = format(addMinutes(parseISO(`2000-01-01T${v.time}`), (minutes + 1440) % 1440 || 60), "HH:mm");
  }
  const { endTime } = withEventEnd({ time: v.time, endTime: v.endTime });
  return { date: v.date as string, time: v.time as string, endTime: endTime as string };
}

/** Marks draft events that clash with the calendar or with each other. */
export async function markOverlaps(ctx: ToolContext, ops: Operation[]) {
  const live = ops.filter((o) => o.status === "draft" || o.status === "failed");
  const slots = live.map((op) => ({ op, slot: slotOf(op) })).filter((s) => s.slot);
  live.forEach((op) => delete op.overlaps);
  if (!slots.length) return;

  const days = slots.map((s) => s.slot!.date).sort();
  const nextDay = format(addDays(parseISO(days[days.length - 1]), 1), "yyyy-MM-dd");
  const from = zonedTime(days[0], 0, 0, ctx.timeZone);
  const to = zonedTime(nextDay, 0, 0, ctx.timeZone);
  if (to.getTime() - from.getTime() > 90 * 86_400_000) return;

  // events this draft moves or deletes are where the draft puts them, not where they are now
  const touched = new Set(live.map((o) => o.args.eventId).filter(Boolean));
  const range = (s: { date: string; time: string; endTime: string }) => {
    const start = localMoment(s.date, s.time, ctx.timeZone).getTime();
    const end = localMoment(s.date, s.endTime, ctx.timeZone).getTime();
    return { start, end: end <= start ? end + 86_400_000 : end };
  };
  const busy = (await listOccurrences(ctx.userId, from, to))
    .filter((o) => !o.allDay && !touched.has(o.id))
    .map((o) => ({
      title: o.title,
      time: localDateTime(o.occurrenceStart, ctx.timeZone).slice(11),
      endTime: localDateTime(o.occurrenceEnd, ctx.timeZone).slice(11),
      start: o.occurrenceStart.getTime(),
      end: o.occurrenceEnd.getTime(),
      op: null as Operation | null,
    }));
  const planned = slots.map(({ op, slot }) => ({ title: op.args.title ?? op.title, time: slot!.time, endTime: slot!.endTime, ...range(slot!), op }));

  for (const p of planned) {
    const clashes = [...busy, ...planned].filter((o) => o.op !== p.op && o.start < p.end && o.end > p.start);
    if (clashes.length) p.op.overlaps = clashes.slice(0, 3).map(({ title, time, endTime }) => ({ title, time, endTime }));
  }
}

/** Fields the user can edit on a draft operation, by tool. */
export const EDITABLE: Record<string, string[]> = {
  create_task: ["title", "description", "dueDate", "dueTime", "priority"],
  update_task: ["title", "description", "dueDate", "dueTime", "priority"],
  create_event: ["title", "date", "time", "endTime", "location", "description"],
  update_event: ["title", "date", "time", "endTime", "location", "description"],
  create_reminder: ["title", "date", "time", "description"],
  update_reminder: ["title", "date", "time", "description"],
  create_note: ["title", "content"],
  add_brainstorm: ["content"],
  update_brainstorm: ["content"],
  create_habit: ["title", "durationDays"],
  create_goal: ["title", "end_date", "description"],
  create_task_list: ["name"],
};

/** The operation with some arguments changed, checked again from scratch. */
export async function editOperation(ctx: ToolContext, op: Operation, patch: Record<string, any>): Promise<Operation> {
  const allowed = EDITABLE[op.tool] ?? [];
  const args = { ...op.args };
  for (const [key, value] of Object.entries(patch)) {
    if (!allowed.includes(key)) continue;
    if (value === undefined || value === null) delete args[key];
    else args[key] = value;
  }
  // a new start without a new end keeps the block's length
  if (op.tool === "create_event" && patch.time && !patch.endTime && op.args.time && op.args.endTime) {
    const minutes = (Date.parse(`2000-01-01T${op.args.endTime}Z`) - Date.parse(`2000-01-01T${op.args.time}Z`)) / 60_000;
    const start = parseISO(`2000-01-01T${String(patch.time).slice(0, 5).padStart(5, "0")}`);
    if (!Number.isNaN(start.getTime())) args.endTime = format(addMinutes(start, (minutes + 1440) % 1440), "HH:mm");
  }
  if ("time" in patch && isEmpty(patch.time)) delete args.endTime; // all day
  return draftOperation(ctx, op.id, op.tool, args);
}

// ── Running ──────────────────────────────────────────────────────────────

const UNDO_CREATE = new Set(["create_task", "create_event", "create_reminder", "create_note", "add_brainstorm", "create_habit"]);

async function undoFor(tool: string, args: any, result: any, before: Snapshot | null, userId: string): Promise<Undo | undefined> {
  const { kind, idArg } = OPERATIONS[tool];
  if (UNDO_CREATE.has(tool) && result?.created?.id) {
    const after = await snapshot(kind, result.created.id, userId);
    return after?.updatedAt && { type: "delete", kind, id: result.created.id, stamp: after.updatedAt.toISOString() };
  }
  if ((tool !== "update_task" && tool !== "update_event") || !before || !result?.updated) return;
  const old = before.values;
  // completing a repeating task creates its next occurrence, which a plain restore wouldn't remove
  if (tool === "update_task" && args.completed !== undefined && old.repeat !== "none") return;
  if (args.repeat !== undefined || args.interval !== undefined || args.weekdays !== undefined || args.repeatUntil !== undefined) return;

  const id = args[idArg!];
  const moved = ["date", "time", "endTime", "endDate"].some((k) => args[k] !== undefined);
  // the update tool can't turn a timed event back into an all-day one
  if (tool === "update_event" && moved && !old.time && (args.time || args.endTime)) return;
  const keys = new Set(Object.keys(args).filter((k) => k !== idArg && k in old));
  if (tool === "update_event" && moved) ["date", "time", "endTime", "endDate"].forEach((k) => keys.add(k));
  if (tool === "update_task") if (args.dueDate !== undefined) keys.add("dueTime");
  const restore: Record<string, any> = { [idArg!]: id };
  for (const key of keys) {
    if (tool === "update_event" && !old.time && (key === "time" || key === "endTime")) continue;
    restore[key] = key === "remindMinutes" ? old[key] ?? -1 : old[key] ?? "";
  }
  const after = await snapshot(kind, id, userId);
  return after?.updatedAt && { type: "restore", kind, id, stamp: after.updatedAt.toISOString(), tool, args: restore };
}

/** Runs one data-changing tool. `result.error` means nothing was changed. */
export async function runOperation(ctx: ToolContext, tool: string, args: any): Promise<AppliedAction> {
  const { kind, idArg } = OPERATIONS[tool];
  const before = idArg ? await snapshot(kind, args[idArg], ctx.userId) : null;
  let result: any;
  try {
    result = await createToolbox(ctx, new Set()).execute(tool, args);
  } catch (err) {
    console.error(`[assistant] ${tool} failed:`, err);
    return { name: tool, args, result: { error: "Something went wrong, so this wasn't changed." } };
  }
  const undo = result?.error ? undefined : await undoFor(tool, args, result, before, ctx.userId).catch(() => undefined);
  return { name: tool, args, result, ...(undo && { undo }) };
}

/** Runs an approved operation, unless the record changed since the user saw the preview. */
export async function applyOperation(ctx: ToolContext, op: Operation): Promise<Operation> {
  const { idArg, kind } = OPERATIONS[op.tool];
  if (idArg) {
    const now = await snapshot(kind, op.args[idArg], ctx.userId);
    if (!now) return { ...op, status: "failed", error: { code: "missing", message: "It no longer exists." } };
    const compared = op.action === "delete" ? Object.keys(op.before ?? {}) : Object.keys(op.args).filter((k) => op.before && k in op.before);
    if (compared.some((k) => !same(now.values[k], op.before![k]))) {
      // shown with the current values, so approving again is an informed choice
      return { ...op, title: now.title, before: now.values, status: "failed", error: { code: "changed", message: "It changed after this was prepared." } };
    }
  }
  const { result, undo } = await runOperation(ctx, op.tool, op.args);
  const { error: _error, ...rest } = op;
  if (result?.error) return { ...rest, status: "failed", error: { code: "invalid", message: String(result.error) } };
  return { ...rest, status: "completed", result, undo };
}

const DELETE_TOOL: Partial<Record<ItemKind, [tool: string, idArg: string]>> = {
  task: ["delete_task", "taskId"],
  event: ["delete_event", "eventId"],
  reminder: ["delete_reminder", "reminderId"],
  note: ["delete_note", "noteId"],
  idea: ["delete_brainstorm", "brainstormId"],
  habit: ["delete_habit", "habitId"],
};

/** Takes a change back, or throws 409 when that would overwrite something newer. */
export async function undoOperation(ctx: ToolContext, undo: Undo, createdSubtasks = 0) {
  const now = await snapshot(undo.kind, undo.id, ctx.userId);
  if (!now) throw new HttpError(409, "It no longer exists, so there is nothing to undo.");
  const grown = undo.type === "delete" && (now.extra ?? 0) !== createdSubtasks;
  if (now.updatedAt?.toISOString() !== undo.stamp || grown) {
    throw new HttpError(409, "It changed since then, so it can't be undone safely.");
  }
  const [tool, args] = undo.type === "delete"
    ? [DELETE_TOOL[undo.kind]![0], { [DELETE_TOOL[undo.kind]![1]]: undo.id }]
    : [undo.tool!, undo.args!];
  const result: any = await createToolbox(ctx, new Set()).execute(tool, args);
  if (result?.error) throw new HttpError(409, result.error);
}
