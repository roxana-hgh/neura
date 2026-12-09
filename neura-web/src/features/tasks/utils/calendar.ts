import {
  addDays,
  addMonths,
  differenceInCalendarDays,
  addWeeks,
  eachDayOfInterval,
  endOfDay,
  endOfMonth,
  endOfWeek,
  format,
  isSameMonth,
  isSameYear,
  startOfDay,
  startOfMonth,
  startOfWeek,
} from "date-fns";
import type { Task } from "@/features/tasks/types/task";
import type { CalendarView } from "@/features/tasks/stores/calendarStore";
import type { WeekStartsOn } from "@/lib/weekStart";
import { compareDueTime, isPastDue } from "@/features/tasks/utils/dueDate";
import i18n from "@/i18n/i18n";

export interface CalendarRange {
  start: Date;
  end: Date;
}

// Visible days for a view: full weeks around the month, the single week, or one day.
// Weeks start on the user's chosen day (Settings → Calendar).
export function getVisibleRange(
  view: CalendarView,
  cursor: Date,
  weekStartsOn: WeekStartsOn,
): CalendarRange {
  if (view === "day") return { start: startOfDay(cursor), end: endOfDay(cursor) };
  if (view === "week") {
    return {
      start: startOfWeek(cursor, { weekStartsOn }),
      end: endOfWeek(cursor, { weekStartsOn }),
    };
  }
  return {
    start: startOfWeek(startOfMonth(cursor), { weekStartsOn }),
    end: endOfWeek(endOfMonth(cursor), { weekStartsOn }),
  };
}

export function getRangeDays(range: CalendarRange): Date[] {
  return eachDayOfInterval(range);
}

export function shiftCursor(view: CalendarView, cursor: Date, step: 1 | -1): Date {
  if (view === "day") return addDays(cursor, step);
  return view === "week" ? addWeeks(cursor, step) : addMonths(cursor, step);
}

export function formatRangeTitle(view: CalendarView, cursor: Date, range: CalendarRange): string {
  if (view === "month") return format(cursor, "MMMM yyyy");
  if (view === "day") return format(cursor, "EEEE, MMMM d, yyyy");

  const { start, end } = range;
  if (!isSameYear(start, end)) {
    return `${format(start, "MMM d, yyyy")} – ${format(end, "MMM d, yyyy")}`;
  }
  if (!isSameMonth(start, end)) {
    return `${format(start, "MMM d")} – ${format(end, "MMM d, yyyy")}`;
  }
  return `${format(start, "MMMM d")} – ${format(end, "d, yyyy")}`;
}

export function dayKey(date: Date | string): string {
  return format(new Date(date), "yyyy-MM-dd");
}

// Past the deadline time when the task has one, otherwise past the due day
export function isTaskOverdue(task: Task): boolean {
  return isPastDue(task);
}

const PRIORITY_ORDER: Record<Task["priority"], number> = { high: 0, medium: 1, low: 2 };

// Open tasks first, then timed ones by time, then by priority, then alphabetically
function compareTasks(a: Task, b: Task): number {
  if (a.completed !== b.completed) return a.completed ? 1 : -1;
  const byTime = compareDueTime(a, b);
  if (byTime !== 0) return byTime;
  const byPriority = PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority];
  if (byPriority !== 0) return byPriority;
  return a.title.localeCompare(b.title);
}

export function groupTasksByDay(tasks: Task[]): Map<string, Task[]> {
  const map = new Map<string, Task[]>();
  for (const task of tasks) {
    if (!task.due_date) continue;
    const key = dayKey(task.due_date);
    const bucket = map.get(key);
    if (bucket) bucket.push(task);
    else map.set(key, [task]);
  }
  for (const bucket of map.values()) bucket.sort(compareTasks);
  return map;
}

export interface CalendarStats {
  total: number;
  completed: number;
  overdue: number;
}

export function getCalendarStats(tasks: Task[]): CalendarStats {
  return {
    total: tasks.length,
    completed: tasks.filter((t) => t.completed).length,
    overdue: tasks.filter(isTaskOverdue).length,
  };
}

export const PRIORITY_STYLES: Record<
  Task["priority"],
  { label: string; dot: string; bar: string; badge: string }
> = {
  high: {
    get label() { return i18n.t("tasks.priority.high"); },
    dot: "bg-rose-500",
    bar: "before:bg-rose-500",
    badge: "bg-rose-500/10 text-rose-600 dark:text-rose-400",
  },
  medium: {
    get label() { return i18n.t("tasks.priority.medium"); },
    dot: "bg-amber-500",
    bar: "before:bg-amber-500",
    badge: "bg-amber-500/10 text-amber-600 dark:text-amber-400",
  },
  low: {
    get label() { return i18n.t("tasks.priority.low"); },
    dot: "bg-sky-500",
    bar: "before:bg-sky-500",
    badge: "bg-sky-500/10 text-sky-600 dark:text-sky-400",
  },
};

/** "Today", "Tomorrow", "In 3 days", "2 days ago" */
export function relativeDayLabel(day: Date): string {
  const diff = differenceInCalendarDays(day, new Date());
  if (diff === 0) return i18n.t("tasks.calendar.today");
  if (diff === 1) return i18n.t("tasks.calendar.tomorrow");
  if (diff === -1) return i18n.t("tasks.calendar.yesterday");
  return diff > 0
    ? i18n.t("tasks.calendar.inDays", { count: diff })
    : i18n.t("tasks.calendar.daysAgo", { count: -diff });
}
