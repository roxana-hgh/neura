import {
  addMinutes, differenceInCalendarDays, endOfDay, format, isSameDay, isToday, isTomorrow, startOfDay,
} from "date-fns";
import i18n from "@/i18n/i18n";
import { formatDueTime } from "@/lib/time";
import type { CalendarEvent, EventOccurrence } from "@/features/events/types/event";

/** "8:30 PM" (ق.ظ / ب.ظ in Persian), like task due times. */
export const formatClock = (d: Date) => formatDueTime(format(d, "HH:mm"));

/** The last day an all-day event covers (its end is the midnight after it). */
export const lastDayOf = (end: Date) => new Date(end.getTime() - 1);

/** "Today", "Tomorrow", "Friday, December 11" (with the year when it isn't this year). */
export function dayLabel(d: Date): string {
  if (isToday(d)) return i18n.t("events.groups.today");
  if (isTomorrow(d)) return i18n.t("events.groups.tomorrow");
  return format(d, d.getFullYear() === new Date().getFullYear() ? "EEEE, MMMM d" : "EEEE, MMMM d, yyyy");
}

const shortDay = (d: Date) => format(d, d.getFullYear() === new Date().getFullYear() ? "MMM d" : "MMM d, yyyy");

/**
 * The time part of a row: "5:30 PM – 7:00 PM", "All day", "Dec 9 – Dec 11",
 * "Dec 9, 10:00 PM – Dec 10, 2:00 AM".
 */
export function formatSpan(start: Date, end: Date, allDay: boolean): string {
  if (allDay) {
    const last = lastDayOf(end);
    return isSameDay(start, last) ? i18n.t("events.item.allDay") : `${shortDay(start)} – ${shortDay(last)}`;
  }
  if (isSameDay(start, end) || end.getTime() === startOfDay(addMinutes(start, 24 * 60)).getTime()) {
    return `${formatClock(start)} – ${formatClock(end)}`;
  }
  return `${shortDay(start)}, ${formatClock(start)} – ${shortDay(end)}, ${formatClock(end)}`;
}

/** True while the occurrence is on. */
export const isHappening = (start: Date, end: Date, now = new Date()) => start <= now && now < end;

export interface RemindOption {
  /** Select value: "none" or minutes */
  value: string;
  minutes: number | null;
  label: string;
}

const REMIND_KEYS: [number | null, string][] = [
  [null, "none"], [0, "atStart"], [5, "m5"], [10, "m10"], [15, "m15"], [30, "m30"], [60, "h1"], [120, "h2"], [1440, "d1"],
];

export const REMIND_OPTIONS: RemindOption[] = REMIND_KEYS.map(([minutes, key]) => ({
  value: minutes === null ? "none" : String(minutes),
  minutes,
  get label() { return i18n.t(`events.remind.${key}` as "events.remind.none"); },
}));

export const remindLabel = (minutes: number | null) =>
  REMIND_OPTIONS.find((o) => o.minutes === minutes)?.label ?? i18n.t("events.remind.none");

/** Days an occurrence covers within the visible days, keyed "yyyy-MM-dd". All-day first, then by start. */
export function groupOccurrencesByDay(occurrences: EventOccurrence[], days: Date[]) {
  const map = new Map<string, EventOccurrence[]>();
  for (const day of days) {
    const from = startOfDay(day).getTime();
    const to = endOfDay(day).getTime();
    const onDay = occurrences.filter(
      (o) => new Date(o.occurrenceStart).getTime() <= to && new Date(o.occurrenceEnd).getTime() > from,
    );
    if (!onDay.length) continue;
    onDay.sort((a, b) =>
      Number(b.allDay) - Number(a.allDay)
      || new Date(a.occurrenceStart).getTime() - new Date(b.occurrenceStart).getTime());
    map.set(format(day, "yyyy-MM-dd"), onDay);
  }
  return map;
}

/** Upcoming events grouped by the day of their next occurrence, in order. */
export function groupByNextDay(events: CalendarEvent[]) {
  const groups: { key: string; day: Date; events: CalendarEvent[] }[] = [];
  for (const e of events) {
    if (!e.nextStart) continue;
    // an event that is already on is listed under today
    const day = startOfDay(new Date(Math.max(new Date(e.nextStart).getTime(), Date.now())));
    const key = format(day, "yyyy-MM-dd");
    const last = groups.at(-1);
    if (last?.key === key) last.events.push(e);
    else groups.push({ key, day, events: [e] });
  }
  return groups;
}

/** Upcoming events starting within `days` days (today counts as day 0). */
export const startingWithin = (events: CalendarEvent[], days: number) =>
  events.filter((e) => e.nextStart && differenceInCalendarDays(new Date(e.nextStart), new Date()) < days);
