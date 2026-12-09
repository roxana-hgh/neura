import type { Event } from "@prisma/client";
import { nextOccurrence, type Repeat } from "@/modules/reminders/reminders.utils";

type Schedule = Pick<Event, "startAt" | "endAt" | "timeZone" | "repeat" | "interval" | "weekdays" | "repeatUntil">;

const FAR_FUTURE = new Date(8_640_000_000_000_000);

const ruleOf = (e: Schedule) => ({
  repeat: e.repeat as Repeat,
  interval: e.interval,
  weekdays: e.weekdays,
  repeatUntil: e.repeatUntil,
});

/** Start of the first occurrence strictly after `after` (the first one counts), or null when the series is over. */
export function startAfter(e: Schedule, after: Date): Date | null {
  if (e.startAt.getTime() > after.getTime()) return e.startAt;
  return nextOccurrence(ruleOf(e), e.startAt, after, e.timeZone);
}

/** Starts of the occurrences that overlap [from, to); every occurrence lasts as long as the first. */
export function occurrenceStarts(e: Schedule, from: Date, to: Date, max = 400): Date[] {
  const duration = e.endAt.getTime() - e.startAt.getTime();
  const out: Date[] = [];
  // an occurrence overlaps `from` when it ends after it, i.e. starts after from - duration
  let start = e.startAt.getTime() + duration > from.getTime()
    ? e.startAt
    : nextOccurrence(ruleOf(e), e.startAt, new Date(from.getTime() - duration), e.timeZone);
  while (start && start.getTime() < to.getTime() && out.length < max) {
    out.push(start);
    start = nextOccurrence(ruleOf(e), e.startAt, start, e.timeZone);
  }
  return out;
}

/** The occurrence that is on now or comes next (one that hasn't ended), or null when the event is over. */
export function currentOrNext(e: Schedule, now: Date) {
  const [start] = occurrenceStarts(e, now, FAR_FUTURE, 1);
  if (!start) return null;
  return { start, end: new Date(start.getTime() + e.endAt.getTime() - e.startAt.getTime()) };
}

/**
 * When to push for the first occurrence starting after `after`: `remindMinutes` before it,
 * but never before `notBefore` (an event added 10 minutes ahead with a 1-hour reminder pushes now).
 */
export function notifyTimeAfter(
  e: Schedule & Pick<Event, "remindMinutes">, after: Date, notBefore: Date = after,
): Date | null {
  if (e.remindMinutes === null) return null;
  const start = startAfter(e, after);
  if (!start) return null;
  return new Date(Math.max(start.getTime() - e.remindMinutes * 60_000, notBefore.getTime()));
}
