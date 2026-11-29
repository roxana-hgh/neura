import { isBefore, parseISO, setHours, setMinutes, startOfDay } from "date-fns";
import type { Task } from "@/features/tasks/types/task";

/** The due day at local midnight. Old tasks have no time, so they stay "all day". */
export function dueDay(task: Pick<Task, "due_date">): Date | null {
  if (!task.due_date) return null;
  // stored as the day at UTC midnight: the first 10 chars are the day the user picked
  return parseISO(task.due_date.slice(0, 10));
}

/** "14:30" → the given day at 14:30 local time. */
export function atTime(day: Date, time: string): Date {
  const [h, m] = time.split(":").map(Number);
  return setMinutes(setHours(startOfDay(day), h), m);
}

/** The exact deadline when the task has a time, else null (all day). */
export function dueAt(task: Pick<Task, "due_date" | "due_time">): Date | null {
  const day = dueDay(task);
  return day && task.due_time ? atTime(day, task.due_time) : null;
}

/** Open and past its deadline: the time when it has one, otherwise the end of the due day. */
export function isPastDue(task: Pick<Task, "due_date" | "due_time" | "completed">, now = new Date()): boolean {
  if (task.completed) return false;
  const day = dueDay(task);
  if (!day) return false;
  const at = dueAt(task);
  return at ? isBefore(at, now) : isBefore(day, startOfDay(now));
}

/** Within a day: tasks with a time first (earliest first), then all-day ones. */
export function compareDueTime(a: Pick<Task, "due_time">, b: Pick<Task, "due_time">): number {
  if (a.due_time && b.due_time) return a.due_time.localeCompare(b.due_time);
  if (a.due_time) return -1;
  if (b.due_time) return 1;
  return 0;
}
