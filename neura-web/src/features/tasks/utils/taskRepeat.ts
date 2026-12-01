import { format } from "date-fns";
import i18n from "@/i18n/i18n";
import { weekdayName } from "@/lib/weekStart";
import type { Task, TaskRepeat } from "@/features/tasks/types/task";
import { dueDay } from "@/features/tasks/utils/dueDate";

/** Labels are getters so they follow the current language. */
export const TASK_REPEAT_LABELS: Record<TaskRepeat, string> = {
  get none() { return i18n.t("tasks.repeat.none"); },
  get daily() { return i18n.t("tasks.repeat.daily"); },
  get weekly() { return i18n.t("tasks.repeat.weekly"); },
  get monthly() { return i18n.t("tasks.repeat.monthly"); },
  get yearly() { return i18n.t("tasks.repeat.yearly"); },
};

const EVERY_N = {
  daily: "tasks.repeat.everyDays",
  weekly: "tasks.repeat.everyWeeks",
  monthly: "tasks.repeat.everyMonths",
  yearly: "tasks.repeat.everyYears",
} as const;

const UNIT = {
  daily: "tasks.repeat.unitDay",
  weekly: "tasks.repeat.unitWeek",
  monthly: "tasks.repeat.unitMonth",
  yearly: "tasks.repeat.unitYear",
} as const;

/** "day" / "days", "week" / "weeks"… for "Every [n] ___" */
export const repeatUnit = (repeat: Exclude<TaskRepeat, "none">, count: number) => i18n.t(UNIT[repeat], { count });

/** "Daily", "Every 2 weeks on Mon, Thu", "Weekdays"; null when the task doesn't repeat. */
export function describeTaskRepeat(
  r: Pick<Task, "repeat" | "repeat_interval" | "repeat_weekdays">,
): string | null {
  if (r.repeat === "none") return null;
  const n = r.repeat_interval || 1;
  let text = n === 1 ? TASK_REPEAT_LABELS[r.repeat] : i18n.t(EVERY_N[r.repeat], { count: n });
  if (r.repeat === "weekly" && r.repeat_weekdays.length) {
    const days = [...r.repeat_weekdays].sort();
    if (n === 1 && days.join() === "1,2,3,4,5") return i18n.t("tasks.repeat.weekdays");
    if (n === 1 && days.length === 7) return TASK_REPEAT_LABELS.daily;
    const separator = i18n.resolvedLanguage === "fa" ? "، " : ", ";
    text = i18n.t("tasks.repeat.onDays", { rule: text, days: days.map((d) => weekdayName(d)).join(separator) });
  }
  return text;
}

/** describeTaskRepeat + ", until Dec 31" when the series has an end. */
export function describeTaskRepeatFull(task: Pick<Task, "repeat" | "repeat_interval" | "repeat_weekdays" | "repeat_until">) {
  const text = describeTaskRepeat(task);
  if (!text || !task.repeat_until) return text;
  return i18n.t("tasks.repeat.until", { rule: text, date: format(dueDay({ due_date: task.repeat_until })!, "MMM d, yyyy") });
}
