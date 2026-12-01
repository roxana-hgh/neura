import {
  addDays, addMonths, addQuarters, addWeeks, addYears, differenceInCalendarDays, endOfMonth, endOfQuarter, endOfWeek,
  endOfYear, format, parseISO, startOfMonth, startOfQuarter, startOfWeek, startOfYear, subDays,
} from "date-fns";
import type { WeekStartsOn } from "@/lib/weekStart";
import type { GoalMetric, GoalPeriod, ReminderPreset } from "@/features/goals/types/goal";
import i18n from "@/i18n/i18n";

const key = (d: Date) => format(d, "yyyy-MM-dd");

const PERIODS: GoalPeriod[] = ["weekly", "monthly", "quarterly", "half_year", "yearly", "custom"];

/** Labels are getters, so they follow the current language. */
export const PERIOD_OPTIONS: { value: GoalPeriod; label: string; group: string }[] = PERIODS.map((value) => ({
  value,
  get label() { return i18n.t(`goals.period.${value}`); },
  get group() { return i18n.t(`goals.periodGroup.${value}`); },
}));

export const PERIOD_LABEL = Object.defineProperties(
  {} as Record<GoalPeriod, string>,
  Object.fromEntries(PERIODS.map((p) => [p, { get: () => i18n.t(`goals.period.${p}`), enumerable: true }])),
);

/**
 * Start / end days of the period containing today (`offset` 0) or the next one (`offset` 1).
 * Weeks follow the user's week start.
 */
export function periodRange(period: GoalPeriod, weekStartsOn: WeekStartsOn, offset = 0, today = new Date()) {
  switch (period) {
    case "weekly": {
      const d = addWeeks(today, offset);
      return { start: key(startOfWeek(d, { weekStartsOn })), end: key(endOfWeek(d, { weekStartsOn })) };
    }
    case "quarterly": {
      const d = addQuarters(today, offset);
      return { start: key(startOfQuarter(d)), end: key(endOfQuarter(d)) };
    }
    case "half_year": {
      const start = offset ? addMonths(startOfMonth(today), 1) : today;
      return { start: key(start), end: key(subDays(addMonths(start, 6), 1)) };
    }
    case "yearly": {
      const d = addYears(today, offset);
      return { start: key(startOfYear(d)), end: key(endOfYear(d)) };
    }
    case "custom":
      return { start: key(today), end: key(addDays(today, 29)) };
    default: {
      const d = addMonths(today, offset);
      return { start: key(startOfMonth(d)), end: key(endOfMonth(d)) };
    }
  }
}

/** "Oct 1 – 31", "Oct 1 – Dec 31", "Oct 1, 2026 – Mar 31, 2027". */
export function formatRange(startKey: string, endKey: string) {
  const s = parseISO(startKey);
  const e = parseISO(endKey);
  if (s.getFullYear() !== e.getFullYear()) return `${format(s, "MMM d, yyyy")} – ${format(e, "MMM d, yyyy")}`;
  if (s.getMonth() === e.getMonth()) return `${format(s, "MMM d")} – ${format(e, "d")}`;
  return `${format(s, "MMM d")} – ${format(e, "MMM d")}`;
}

/** "12 days left", "Ends today", "Starts in 3 days", "Ended Oct 20". */
export function timeLeftLabel(startKey: string, endKey: string, today = new Date()) {
  const toStart = differenceInCalendarDays(parseISO(startKey), today);
  if (toStart > 0) return i18n.t("goals.startsIn", { count: toStart });
  const left = differenceInCalendarDays(parseISO(endKey), today);
  if (left < 0) return i18n.t("goals.ended", { date: format(parseISO(endKey), "MMM d") });
  if (left === 0) return i18n.t("goals.endsToday");
  return i18n.t("goals.daysLeft", { count: left });
}

const METRICS: GoalMetric[] = ["manual", "numeric", "milestone", "task"];

export const METRIC_OPTIONS: { value: GoalMetric; label: string; description: string }[] = METRICS.map((value) => ({
  value,
  get label() { return i18n.t(`goals.metric.${value}`); },
  get description() { return i18n.t(`goals.metric.${value}Hint`); },
}));

export const METRIC_LABEL = Object.defineProperties(
  {} as Record<GoalMetric, string>,
  Object.fromEntries(METRICS.map((m) => [m, { get: () => i18n.t(`goals.metric.${m}`), enumerable: true }])),
);

/** Reminder presets offered on a new goal, and which are on by default for the period. */
export const PRESET_OPTIONS: { value: ReminderPreset; label: string; hint: string }[] = (
  ["review", "checkin", "deadline"] as const
).map((value) => ({
  value,
  get label() { return i18n.t(`goals.presets.${value}`); },
  get hint() { return i18n.t(`goals.presets.${value}Hint`); },
}));

export function defaultPresets(period: GoalPeriod): ReminderPreset[] {
  if (period === "weekly") return ["deadline"];
  if (period === "monthly" || period === "custom") return ["review", "deadline"];
  return ["review", "checkin", "deadline"];
}

/** Suggestions for the free-text category field, in the current language. */
export const goalCategories = () =>
  (["health", "career", "learning", "finance", "personal", "relationships"] as const).map((c) => i18n.t(`goals.categories.${c}`));
