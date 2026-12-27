import { addDays, differenceInCalendarDays, endOfDay, isSameDay, startOfDay } from "date-fns";
import type { Task } from "@/features/tasks/types/task";
import { compareDueTime, dueAt, dueDay, isPastDue } from "@/features/tasks/utils/dueDate";
import type { EventOccurrence } from "@/features/events/types/event";
import type { Reminder } from "@/features/reminders/types/reminder";
import type { Habit, HabitsResponse } from "@/features/habits/types/habit";

/**
 * What goes where on the dashboard. Every record has one home: events and timed deadlines on the
 * timeline, what needs doing in Priority tasks, reminders and everything after today in Upcoming.
 */

/** How many days "Upcoming" looks ahead. */
export const UPCOMING_DAYS = 30;

// ── Timeline (today, by the clock) ─────────────────────────────────────────

export type TimelineItem =
  | { kind: "event"; key: string; start: Date; end: Date; occurrence: EventOccurrence }
  /** The deadline of a task that has a time today; the task itself is in Priority tasks */
  | { kind: "deadline"; key: string; start: Date; end: Date; task: Task };

export interface Timeline {
  allDay: EventOccurrence[];
  items: TimelineItem[];
}

const coversDay = (o: EventOccurrence, day: Date) =>
  new Date(o.occurrenceStart) <= endOfDay(day) && new Date(o.occurrenceEnd) > startOfDay(day);

/** All-day events (and timed ones running through the whole day) go in a lane above the clock. */
const wholeDay = (o: EventOccurrence, day: Date) =>
  o.allDay || (new Date(o.occurrenceStart) <= startOfDay(day) && new Date(o.occurrenceEnd) > endOfDay(day));

export function buildTimeline(occurrences: EventOccurrence[], tasks: Task[], now: Date): Timeline {
  const allDay: EventOccurrence[] = [];
  const items: TimelineItem[] = [];

  for (const o of occurrences) {
    if (!coversDay(o, now)) continue;
    if (wholeDay(o, now)) allDay.push(o);
    else {
      items.push({
        kind: "event", key: `e-${o.id}-${o.occurrenceStart}`,
        start: new Date(o.occurrenceStart), end: new Date(o.occurrenceEnd), occurrence: o,
      });
    }
  }
  for (const task of tasks) {
    const at = dueAt(task);
    if (at && isSameDay(at, now)) items.push({ kind: "deadline", key: `t-${task.id}`, start: at, end: at, task });
  }

  items.sort((a, b) => a.start.getTime() - b.start.getTime() || Number(a.kind === "deadline") - Number(b.kind === "deadline"));
  return { allDay, items };
}

/** Events that are on now or still to come today. */
export const eventsAhead = (timeline: Timeline, now: Date) =>
  timeline.items.filter((i): i is Extract<TimelineItem, { kind: "event" }> => i.kind === "event" && i.end > now);

const DAY_ENDS_AT = 21;
const MIN_FREE_MS = 60 * 60_000;

/**
 * The longest gap of an hour or more left between today's events, up to 9 PM. Null when there are no
 * events to fit around, or when an all-day one means we can't tell.
 */
export function freeWindow(timeline: Timeline, now: Date): { start: Date; end: Date } | null {
  const events = eventsAhead(timeline, now);
  if (!events.length || timeline.allDay.length) return null;
  const dayEnd = new Date(startOfDay(now).getTime());
  dayEnd.setHours(DAY_ENDS_AT);

  let best: { start: Date; end: Date } | null = null;
  let from = now;
  for (const next of [...events, null]) {
    const to = next && next.start < dayEnd ? next.start : dayEnd;
    const length = to.getTime() - from.getTime();
    if (length >= MIN_FREE_MS && (!best || length > best.end.getTime() - best.start.getTime())) best = { start: from, end: to };
    if (next && next.end > from) from = next.end;
  }
  return best;
}

/** The first two of today's remaining events that overlap. */
export function firstConflict(timeline: Timeline, now: Date): [EventOccurrence, EventOccurrence] | null {
  const events = eventsAhead(timeline, now);
  for (let i = 1; i < events.length; i++) {
    const clash = events.slice(0, i).find((e) => e.end > events[i].start);
    if (clash) return [clash.occurrence, events[i].occurrence];
  }
  return null;
}

// ── Priority tasks ─────────────────────────────────────────────────────────

export type PriorityReason = "overdue" | "today" | "important";

export interface PriorityTask {
  task: Task;
  reason: PriorityReason;
}

const PRIORITY_RANK: Record<Task["priority"], number> = { high: 0, medium: 1, low: 2 };

/**
 * Open tasks that need attention: overdue, due today, or high priority and due within 3 days (or undated).
 * Ordered by the user's own data: due before "soon", then priority, then linked to a goal, then today
 * before older, then the earliest.
 */
export function priorityTasks(tasks: Task[], now: Date): PriorityTask[] {
  const today = startOfDay(now);
  const picked: PriorityTask[] = [];
  for (const task of tasks) {
    if (task.completed) continue;
    const day = dueDay(task);
    if (isPastDue(task, now)) picked.push({ task, reason: "overdue" });
    else if (day && isSameDay(day, today)) picked.push({ task, reason: "today" });
    else if (task.priority === "high" && (!day || differenceInCalendarDays(day, today) <= 3)) picked.push({ task, reason: "important" });
  }

  return picked.sort(
    (a, b) =>
      Number(a.reason === "important") - Number(b.reason === "important")
      || PRIORITY_RANK[a.task.priority] - PRIORITY_RANK[b.task.priority]
      || Number(!a.task.goal) - Number(!b.task.goal)
      || Number(a.reason === "overdue") - Number(b.reason === "overdue")
      // overdue: the most recent first, it's the likeliest to still matter; no date goes last
      || (a.reason === "overdue"
        ? (b.task.due_date ?? "").localeCompare(a.task.due_date ?? "")
        : (a.task.due_date ?? "9").localeCompare(b.task.due_date ?? "9"))
      || compareDueTime(a.task, b.task),
  );
}

const MAX_PRIORITY = 5;

/** The few to show: old overdue tasks never crowd out today's work (the rest are counted, not listed). */
export function shownPriorities(items: PriorityTask[]): PriorityTask[] {
  const current = items.filter((i) => i.reason !== "overdue").length;
  let overdueLeft = Math.max(2, 3 - current);
  return items.filter((i) => i.reason !== "overdue" || overdueLeft-- > 0).slice(0, MAX_PRIORITY);
}

// ── Upcoming & reminders ───────────────────────────────────────────────────

/** `waiting`: reminders from before today that were never done */
export type UpcomingGroup = "waiting" | "today" | "tomorrow" | "later";

export type UpcomingItem = { key: string; at: Date; group: UpcomingGroup } & (
  | { kind: "event"; occurrence: EventOccurrence }
  | { kind: "task"; task: Task }
  /** `missed`: its time has passed and it isn't done */
  | { kind: "reminder"; reminder: Reminder; missed: boolean }
);

/** Older reminders still waiting to be done; more than this are only counted. */
export const MAX_WAITING = 2;

/** Reminders from before today that were never done (goal check-ins belong to their goal). */
export const waitingReminders = (reminders: Reminder[], now: Date) =>
  reminders.filter((r) => r.status === "active" && r.origin !== "goal_auto" && new Date(r.nextAt) < startOfDay(now));

interface UpcomingInput {
  occurrences: EventOccurrence[];
  tasks: Task[];
  reminders: Reminder[];
  timeline: Timeline;
  /** Tasks already listed in Priority tasks */
  shown: PriorityTask[];
  now: Date;
}

/** Today's reminders, then events, deadlines and reminders of the coming month, in order; each record once. */
export function upcomingItems({ occurrences, tasks, reminders, timeline, shown, now }: UpcomingInput): UpcomingItem[] {
  const tonight = endOfDay(now);
  const horizon = endOfDay(addDays(now, UPCOMING_DAYS));
  const groupOf = (at: Date): UpcomingGroup =>
    at < startOfDay(now) ? "waiting" : at <= tonight ? "today" : isSameDay(at, addDays(now, 1)) ? "tomorrow" : "later";
  const items: UpcomingItem[] = [];

  // a series shows its next occurrence only, and not at all when today's is on the timeline
  const seen = new Set([...timeline.allDay, ...timeline.items.flatMap((i) => (i.kind === "event" ? [i.occurrence] : []))].map((o) => o.id));
  const byStart = [...occurrences].sort((a, b) => a.occurrenceStart.localeCompare(b.occurrenceStart));
  for (const o of byStart) {
    const at = new Date(o.occurrenceStart);
    if (at <= tonight || at > horizon || seen.has(o.id)) continue;
    seen.add(o.id);
    items.push({ kind: "event", key: `e-${o.id}`, at, group: groupOf(at), occurrence: o });
  }

  const listed = new Set(shown.map((p) => p.task.id));
  for (const task of tasks) {
    const day = dueDay(task);
    if (task.completed || !day || day <= tonight || day > horizon || listed.has(task.id)) continue;
    const at = dueAt(task) ?? day;
    items.push({ kind: "task", key: `t-${task.id}`, at, group: groupOf(at), task });
  }

  const waiting = new Set(
    waitingReminders(reminders, now).sort((a, b) => b.nextAt.localeCompare(a.nextAt)).slice(0, MAX_WAITING).map((r) => r.id),
  );
  for (const r of reminders) {
    if (r.status !== "active" || r.origin === "goal_auto") continue;
    const at = new Date(r.nextAt);
    if (at > horizon || (at < startOfDay(now) && !waiting.has(r.id))) continue;
    items.push({ kind: "reminder", key: `r-${r.id}`, at, group: groupOf(at), reminder: r, missed: at < now });
  }

  return items.sort((a, b) => a.at.getTime() - b.at.getTime());
}

/** Whether an event occurrence is an all-day item on that day (no clock time to show). */
export const isWholeDayOn = wholeDay;

// ── Habits ─────────────────────────────────────────────────────────────────

/** Habits that count today: started, not ended, not archived. */
export const habitsOfToday = (data: HabitsResponse | undefined): Habit[] =>
  data?.habits.filter((h) => !h.isArchived && h.startKey <= data.today && (h.lastKey === null || h.lastKey >= data.today)) ?? [];
