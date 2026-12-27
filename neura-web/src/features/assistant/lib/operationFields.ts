import { format, parseISO } from "date-fns";
import i18n from "@/i18n/i18n";
import { formatDueTime } from "@/lib/time";
import en from "@/i18n/locales/en/assistant";
import type { FieldValue, Operation } from "@/features/assistant/types/agent";

type KnownField = keyof typeof en.preview.fields;
const isKnown = (key: string): key is KnownField => key in en.preview.fields;

const DATES = ["dueDate", "date", "endDate", "repeatUntil", "start_date", "end_date"];
const TIMES = ["dueTime", "time", "endTime"];
/** Shown as text of its own, not as a labelled value */
const PROSE = ["title", "description", "content"];
/** Not worth a line: ids (a list shows its name) and looks */
const isHidden = (key: string) => (/Ids?$/.test(key) && key !== "listId") || key === "color";

const isEmpty = (v: FieldValue) => v === undefined || v === null || v === "";

/** `2026-05-04` → "Mon, May 4" */
export const dayText = (day: string) => format(parseISO(day), "EEE, MMM d");

export const fieldLabel = (key: string) =>
  isKnown(key) ? i18n.t(`assistant.preview.fields.${key}`) : key.replace(/_/g, " ").replace(/([a-z])([A-Z])/g, "$1 $2").toLowerCase();

/** A value as the user reads it. */
export function fieldText(key: string, value: FieldValue, labels?: Record<string, string>): string {
  if (isEmpty(value)) return i18n.t("assistant.preview.empty");
  if (key === "listId") return labels?.listId ?? "…";
  if (typeof value === "boolean") return i18n.t(value ? "assistant.preview.yes" : "assistant.preview.no");
  if (Array.isArray(value)) {
    return value.map((v) => (v && typeof v === "object" ? String((v as { title?: string; name?: string }).title ?? (v as { name?: string }).name ?? "") : String(v))).filter(Boolean).join(", ");
  }
  const text = String(value);
  if (DATES.includes(key) && /^\d{4}-\d{2}-\d{2}$/.test(text)) return dayText(text);
  if (TIMES.includes(key) && /^\d{2}:\d{2}$/.test(text)) return formatDueTime(text);
  if (key === "priority" && (text === "low" || text === "medium" || text === "high")) return i18n.t(`tasks.priority.${text}`);
  return text;
}

export interface FieldChange {
  key: string;
  /** Updates only */
  from?: string;
  to: string;
}

/** Everything an update changes, as current → proposed. */
export const changesOf = (op: Operation): FieldChange[] =>
  Object.keys(op.args)
    .filter((key) => !isHidden(key))
    .map((key) => ({
      key,
      // without a known current value (adding subtasks, logging progress) only the new one is shown
      from: op.before && key in op.before && key !== "listId" ? fieldText(key, op.before[key]) : undefined,
      to: fieldText(key, op.args[key], op.labels),
    }));

const text = (v: FieldValue) => (typeof v === "string" && v ? v : undefined);

/** The day an operation belongs to, for grouping. */
export const dayOf = (op: Operation) =>
  text(op.args.date) ?? text(op.args.dueDate) ?? text(op.before?.date) ?? text(op.before?.dueDate);

/** "Mon, May 4 · 9:00 AM – 10:00 AM" */
export function whenText(op: Operation, withDay = true) {
  const { date, dueDate, time, dueTime, endTime } = op.args;
  const day = text(date) ?? text(dueDate);
  if (!day) return undefined;
  const start = text(time) ?? text(dueTime);
  const end = text(endTime);
  const hours = start
    ? [start, end].filter((v) => !!v).map((v) => formatDueTime(v!)).join(" – ")
    : op.kind === "event" ? i18n.t("assistant.preview.allDay") : undefined;
  return [withDay && dayText(day), hours].filter(Boolean).join(" · ") || undefined;
}

/** What a new item holds besides its title, time and text. */
export const extrasOf = (op: Operation) =>
  Object.keys(op.args)
    .filter((key) => !isHidden(key) && !PROSE.includes(key) && !["date", "dueDate", "time", "dueTime", "endTime", "name"].includes(key) && !isEmpty(op.args[key]))
    .map((key) => ({ key, text: fieldText(key, op.args[key], op.labels) }));

/** Fields that can be edited before approving, by tool (the API accepts the same ones). */
export const EDITABLE: Record<string, KnownField[]> = {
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

export const inputTypeOf = (key: string) =>
  DATES.includes(key) ? "date" : TIMES.includes(key) ? "time" : key === "durationDays" ? "number" : "text";
