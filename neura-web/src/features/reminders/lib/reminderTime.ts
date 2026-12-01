import {
  addDays, addHours, addMinutes, differenceInCalendarDays, format, isPast, isToday, isTomorrow, set, startOfDay,
} from "date-fns";
import i18n from "@/i18n/i18n";
import { weekdayMin, weekdayName } from "@/lib/weekStart";
import type { Reminder, ReminderRepeat } from "@/features/reminders/types/reminder";

export const userTimeZone = () => Intl.DateTimeFormat().resolvedOptions().timeZone;

/** Local date + "HH:mm" → Date. */
export function combineDateTime(dateKey: string, time: string): Date {
  const [y, m, d] = dateKey.split("-").map(Number);
  const [hh, mm] = time.split(":").map(Number);
  return new Date(y, m - 1, d, hh, mm, 0, 0);
}

/** "Today 09:00", "Tomorrow 18:30", "Fri 09:00", "Nov 12 09:00", "Nov 12, 2027 09:00". */
export function formatWhen(iso: string): string {
  const d = new Date(iso);
  const time = format(d, "HH:mm");
  const at = (day: string) => i18n.t("reminders.when", { day, time });
  if (isToday(d)) return at(i18n.t("tasks.due.today"));
  if (isTomorrow(d)) return at(i18n.t("tasks.due.tomorrow"));
  const diff = differenceInCalendarDays(d, new Date());
  if (diff === -1) return at(i18n.t("tasks.due.yesterday"));
  if (diff > 1 && diff < 7) return at(format(d, "EEE"));
  if (d.getFullYear() === new Date().getFullYear()) return at(format(d, "MMM d"));
  return at(format(d, "MMM d, yyyy"));
}

const EVERY_N = {
  daily: "tasks.repeat.everyDays",
  weekly: "tasks.repeat.everyWeeks",
  monthly: "tasks.repeat.everyMonths",
  yearly: "tasks.repeat.everyYears",
} as const;

/** "Daily", "Every 2 weeks on Mon, Wed", "Monthly", … or null for one-off reminders (same phrases as task repeats). */
export function describeRepeat(r: Pick<Reminder, "repeat" | "interval" | "weekdays">): string | null {
  if (r.repeat === "none") return null;
  const n = r.interval;
  let text = n === 1 ? REPEAT_LABELS[r.repeat] : i18n.t(EVERY_N[r.repeat], { count: n });
  if (r.repeat === "weekly" && r.weekdays.length) {
    const days = [...r.weekdays].sort();
    if (n === 1 && days.join() === "1,2,3,4,5") return i18n.t("tasks.repeat.weekdays");
    if (n === 1 && days.length === 7) return REPEAT_LABELS.daily;
    const separator = i18n.resolvedLanguage === "fa" ? "، " : ", ";
    text = i18n.t("tasks.repeat.onDays", { rule: text, days: days.map((d) => weekdayName(d)).join(separator) });
  }
  return text;
}

export const isOverdue = (r: Pick<Reminder, "nextAt" | "status">) => r.status === "active" && isPast(new Date(r.nextAt));

export interface TimePreset {
  /** stable id ("tomorrow"), the label is translated */
  id: string;
  label: string;
  at: () => Date;
}

/** Quick picks for a new reminder's time. */
export function quickTimePresets(now = new Date()): TimePreset[] {
  const evening = set(now, { hours: 18, minutes: 0, seconds: 0, milliseconds: 0 });
  return [
    { id: "hour", label: i18n.t("reminders.presets.inHour"), at: () => roundUp(addHours(new Date(), 1)) },
    ...(now < addHours(evening, -1) ? [{ id: "evening", label: i18n.t("reminders.presets.thisEvening"), at: () => evening }] : []),
    { id: "tomorrow", label: i18n.t("reminders.presets.tomorrow9"), at: () => set(addDays(startOfDay(new Date()), 1), { hours: 9 }) },
    { id: "week", label: i18n.t("reminders.presets.nextWeek"), at: () => set(addDays(startOfDay(new Date()), 7), { hours: 9 }) },
  ];
}

/** Snooze choices; "This evening" only while it's still ahead. */
export function snoozePresets(now = new Date()): TimePreset[] {
  const evening = set(now, { hours: 18, minutes: 0, seconds: 0, milliseconds: 0 });
  return [
    { id: "10m", label: i18n.t("reminders.presets.tenMinutes"), at: () => addMinutes(new Date(), 10) },
    { id: "1h", label: i18n.t("reminders.presets.oneHour"), at: () => addHours(new Date(), 1) },
    ...(now < evening ? [{ id: "evening", label: i18n.t("reminders.presets.thisEvening18"), at: () => evening }] : []),
    { id: "tomorrow", label: i18n.t("reminders.presets.tomorrow9"), at: () => set(addDays(startOfDay(new Date()), 1), { hours: 9 }) },
  ];
}

/** Next quarter hour, so "in 1 hour" gives 15:15 rather than 15:07. */
function roundUp(d: Date) {
  const m = d.getMinutes();
  return set(d, { minutes: Math.ceil(m / 15) * 15, seconds: 0, milliseconds: 0 });
}

export type ReminderGroup = "overdue" | "today" | "tomorrow" | "week" | "later" | "paused";

export const GROUP_LABELS: Record<ReminderGroup, string> = {
  get overdue() { return i18n.t("reminders.groups.overdue"); },
  get today() { return i18n.t("reminders.groups.today"); },
  get tomorrow() { return i18n.t("reminders.groups.tomorrow"); },
  get week() { return i18n.t("reminders.groups.week"); },
  get later() { return i18n.t("reminders.groups.later"); },
  get paused() { return i18n.t("reminders.groups.paused"); },
};

export function groupOf(r: Reminder): ReminderGroup {
  if (r.status === "paused") return "paused";
  const d = new Date(r.nextAt);
  if (isPast(d)) return "overdue";
  if (isToday(d)) return "today";
  if (isTomorrow(d)) return "tomorrow";
  return differenceInCalendarDays(d, new Date()) < 7 ? "week" : "later";
}

export const REPEAT_LABELS: Record<ReminderRepeat, string> = {
  get none() { return i18n.t("tasks.repeat.none"); },
  get daily() { return i18n.t("tasks.repeat.daily"); },
  get weekly() { return i18n.t("tasks.repeat.weekly"); },
  get monthly() { return i18n.t("tasks.repeat.monthly"); },
  get yearly() { return i18n.t("tasks.repeat.yearly"); },
};

/** Weekday toggle labels, 0 = Sunday */
export const weekdayLetter = weekdayMin;
