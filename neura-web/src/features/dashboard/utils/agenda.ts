import { addDays, differenceInCalendarDays, endOfDay, format, isSameDay, startOfDay } from "date-fns";
import type { Task } from "@/features/tasks/types/task";
import { compareDueTime, dueAt, dueDay, isPastDue } from "@/features/tasks/utils/dueDate";
import type { EventOccurrence } from "@/features/events/types/event";
import type { Reminder } from "@/features/reminders/types/reminder";
import type { HabitsResponse } from "@/features/habits/types/habit";

/** How many days the "Upcoming" card looks ahead (tomorrow counts as the first). */
export const UPCOMING_DAYS = 6;

/** Tags (and words) that mark a task as life admin rather than work: bills, meals, calls, chores. */
const LIFE_PATTERN = /bill|meal|call|chore|home|house|errand|pay|clean|قبض|قسط|اجاره|خرید|تماس|زنگ|خانه|غذا|پرداخت|نظافت/i;

export const isLifeTask = (task: Task) => (task.tags ?? []).some((tag) => LIFE_PATTERN.test(tag.name));

export type LifeKind = "bill" | "call" | "shop" | "home" | "other";

/** A rough category for the row icon, from the tags and the title. */
export function lifeKind(text: string): LifeKind {
  if (/bill|pay|rent|invoice|قبض|قسط|اجاره|پرداخت|بیمه/i.test(text)) return "bill";
  if (/call|phone|text|تماس|زنگ|پیام/i.test(text)) return "call";
  if (/buy|shop|grocer|خرید|بخر/i.test(text)) return "shop";
  if (/clean|wash|laundry|cook|meal|home|house|fix|نظافت|شستن|لباس|غذا|آشپزی|خانه|تعمیر/i.test(text)) return "home";
  return "other";
}

// ── Timeline (today, by the clock) ─────────────────────────────────────────

export type TimelineItem =
  | { kind: "event"; key: string; start: Date; end: Date; occurrence: EventOccurrence }
  | { kind: "task"; key: string; start: Date; end: Date; task: Task }
  | { kind: "reminder"; key: string; start: Date; end: Date; reminder: Reminder };

export interface Timeline {
  allDay: EventOccurrence[];
  items: TimelineItem[];
}

const coversDay = (o: EventOccurrence, day: Date) =>
  new Date(o.occurrenceStart) <= endOfDay(day) && new Date(o.occurrenceEnd) > startOfDay(day);

/** All-day events (and timed ones running through the whole day) go in a lane above the clock. */
const wholeDay = (o: EventOccurrence, day: Date) =>
  o.allDay || (new Date(o.occurrenceStart) <= startOfDay(day) && new Date(o.occurrenceEnd) > endOfDay(day));

export function buildTimeline(occurrences: EventOccurrence[], tasks: Task[], reminders: Reminder[], now: Date): Timeline {
  const allDay: EventOccurrence[] = [];
  const items: TimelineItem[] = [];

  for (const o of occurrences) {
    if (!coversDay(o, now)) continue;
    if (wholeDay(o, now)) {
      allDay.push(o);
      continue;
    }
    items.push({
      kind: "event",
      key: `e-${o.id}-${o.occurrenceStart}`,
      start: new Date(o.occurrenceStart),
      end: new Date(o.occurrenceEnd),
      occurrence: o,
    });
  }

  for (const task of tasks) {
    const at = dueAt(task);
    if (!at || !isSameDay(at, now)) continue;
    // a deadline is a moment: a short block so "now" can sit after it
    items.push({ kind: "task", key: `t-${task.id}`, start: at, end: new Date(at.getTime() + 60_000), task });
  }

  for (const r of reminders) {
    const at = new Date(r.nextAt);
    if (r.status !== "active" || !isSameDay(at, now)) continue;
    items.push({ kind: "reminder", key: `r-${r.id}`, start: at, end: new Date(at.getTime() + 60_000), reminder: r });
  }

  items.sort((a, b) => a.start.getTime() - b.start.getTime());
  return { allDay, items };
}

// ── Priority tasks ─────────────────────────────────────────────────────────

export type PriorityReason = "overdue" | "today" | "important";

export interface PriorityTask {
  task: Task;
  reason: PriorityReason;
}

const PRIORITY_RANK: Record<Task["priority"], number> = { high: 0, medium: 1, low: 2 };

/**
 * Open tasks that need attention: overdue, due today (all-day ones; timed ones are on the timeline),
 * and high-priority ones due within 3 days or with no date. Life admin has its own card.
 */
export function priorityTasks(tasks: Task[], now: Date): PriorityTask[] {
  const today = startOfDay(now);
  const picked: PriorityTask[] = [];

  for (const task of tasks) {
    if (task.completed || isLifeTask(task)) continue;
    const day = dueDay(task);
    const timedToday = !!task.due_time && !!day && isSameDay(day, today);
    if (timedToday) continue;

    if (day && isPastDue(task, now)) picked.push({ task, reason: "overdue" });
    else if (day && isSameDay(day, today)) picked.push({ task, reason: "today" });
    else if (task.priority === "high" && (!day || differenceInCalendarDays(day, today) <= 3)) {
      picked.push({ task, reason: "important" });
    }
  }

  const order: Record<PriorityReason, number> = { overdue: 0, today: 1, important: 2 };
  return picked.sort(
    (a, b) =>
      order[a.reason] - order[b.reason]
      || PRIORITY_RANK[a.task.priority] - PRIORITY_RANK[b.task.priority]
      || (a.task.due_date ?? "").localeCompare(b.task.due_date ?? "")
      || compareDueTime(a.task, b.task),
  );
}

// ── Upcoming (the next days) ───────────────────────────────────────────────

export type UpcomingItem =
  | { kind: "event"; key: string; occurrence: EventOccurrence }
  | { kind: "task"; key: string; task: Task };

export interface UpcomingDay {
  key: string;
  day: Date;
  items: UpcomingItem[];
}

export function upcomingDays(occurrences: EventOccurrence[], tasks: Task[], now: Date): UpcomingDay[] {
  const days: UpcomingDay[] = [];

  for (let i = 1; i <= UPCOMING_DAYS; i++) {
    const day = addDays(startOfDay(now), i);
    const items: UpcomingItem[] = [];

    const events = occurrences
      .filter((o) => coversDay(o, day))
      .sort(
        (a, b) =>
          Number(wholeDay(b, day)) - Number(wholeDay(a, day))
          || new Date(a.occurrenceStart).getTime() - new Date(b.occurrenceStart).getTime(),
      );
    for (const o of events) items.push({ kind: "event", key: `e-${o.id}-${o.occurrenceStart}`, occurrence: o });

    const dayTasks = tasks
      .filter((task) => !task.completed && !isLifeTask(task) && task.due_date && isSameDay(dueDay(task)!, day))
      .sort((a, b) => compareDueTime(a, b) || PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority]);
    for (const task of dayTasks) items.push({ kind: "task", key: `t-${task.id}`, task });

    if (items.length) days.push({ key: format(day, "yyyy-MM-dd"), day, items });
  }
  return days;
}

/** Whether an event occurrence is an all-day item on that day (no clock time to show). */
export const isWholeDayOn = wholeDay;

// ── Life reminders ─────────────────────────────────────────────────────────

export type LifeItem =
  | { kind: "reminder"; key: string; at: Date; overdue: boolean; reminder: Reminder }
  | { kind: "task"; key: string; at: Date | null; overdue: boolean; task: Task };

/**
 * Reminders (except goal check-ins, which belong to their goal) up to a week ahead, and open life-admin
 * tasks (tagged Bills, Meal, Call, Home…) that are overdue, due within a week or undated.
 */
export function lifeItems(tasks: Task[], reminders: Reminder[], now: Date): LifeItem[] {
  const horizon = endOfDay(addDays(now, UPCOMING_DAYS));
  const items: LifeItem[] = [];

  for (const r of reminders) {
    if (r.status !== "active" || r.origin === "goal_auto") continue;
    const at = new Date(r.nextAt);
    if (at > horizon) continue;
    items.push({ kind: "reminder", key: `r-${r.id}`, at, overdue: at < now, reminder: r });
  }

  for (const task of tasks) {
    if (task.completed || !isLifeTask(task)) continue;
    const day = dueDay(task);
    if (day && day > horizon) continue;
    items.push({ kind: "task", key: `t-${task.id}`, at: dueAt(task) ?? day, overdue: isPastDue(task, now), task });
  }

  // overdue first, then by time; undated tasks last
  return items.sort((a, b) => {
    if (a.overdue !== b.overdue) return a.overdue ? -1 : 1;
    if (!a.at || !b.at) return a.at ? -1 : b.at ? 1 : 0;
    return a.at.getTime() - b.at.getTime();
  });
}

// ── Today's numbers ────────────────────────────────────────────────────────

export interface TodaySummary {
  tasksTotal: number;
  tasksDone: number;
  overdue: number;
  events: number;
  reminders: number;
}

export function todaySummary(tasks: Task[], timeline: Timeline, now: Date): TodaySummary {
  let tasksTotal = 0;
  let tasksDone = 0;
  let overdue = 0;
  for (const task of tasks) {
    const day = dueDay(task);
    if (!day) continue;
    if (isSameDay(day, now)) {
      tasksTotal++;
      if (task.completed) tasksDone++;
    }
    if (isPastDue(task, now)) overdue++;
  }
  return {
    tasksTotal,
    tasksDone,
    overdue,
    events: timeline.allDay.length + timeline.items.filter((i) => i.kind === "event").length,
    reminders: timeline.items.filter((i) => i.kind === "reminder").length,
  };
}

/** Habits that count today (started, not ended, not archived) and how many are checked in. */
export function habitsToday(habits: HabitsResponse | undefined): { done: number; total: number } {
  if (!habits) return { done: 0, total: 0 };
  const active = habits.habits.filter(
    (h) => !h.isArchived && h.startKey <= habits.today && (h.lastKey === null || h.lastKey >= habits.today),
  );
  return { done: active.filter((h) => h.doneToday).length, total: active.length };
}
