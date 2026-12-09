import type { Event, Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { HttpError, notFound } from "@/utils/http-error";
import type { Repeat } from "@/modules/reminders/reminders.utils";
import { currentOrNext, notifyTimeAfter, occurrenceStarts } from "@/modules/events/events.utils";

export const EVENT_VIEWS = ["upcoming", "past"] as const;
export type EventView = (typeof EVENT_VIEWS)[number];

const DAY_MS = 86_400_000;
/** Longest single occurrence. */
const MAX_DURATION_MS = 366 * DAY_MS;
/** Widest range GET /events/calendar answers. */
export const MAX_RANGE_DAYS = 100;

/** Validated request body (the controller has already checked types). */
export interface EventInput {
  title?: string;
  description?: string | null;
  location?: string | null;
  color?: string;
  allDay?: boolean;
  startAt?: Date;
  endAt?: Date;
  timeZone?: string;
  repeat?: Repeat;
  interval?: number;
  weekdays?: number[];
  repeatUntil?: Date | null;
  remindMinutes?: number | null;
}

const SCHEDULE_KEYS = [
  "startAt", "endAt", "timeZone", "repeat", "interval", "weekdays", "repeatUntil", "remindMinutes",
] as const satisfies (keyof EventInput)[];

function assertSchedule(e: Pick<Event, "startAt" | "endAt">) {
  const duration = e.endAt.getTime() - e.startAt.getTime();
  if (duration <= 0) throw new HttpError(400, "end_at must be after start_at");
  if (duration > MAX_DURATION_MS) throw new HttpError(400, "An event can last one year at most");
}

/** The event with the occurrence that is on now or comes next (null once it's over). */
function withNext(e: Event, now: Date) {
  const next = currentOrNext(e, now);
  return { ...e, nextStart: next?.start ?? null, nextEnd: next?.end ?? null };
}

/**
 * upcoming: events that are on now or still to come, soonest first (a series once, at its next occurrence).
 * past: events that are over, latest first.
 */
export async function listEvents(userId: string, view: EventView) {
  const now = new Date();
  if (view === "upcoming") {
    const events = await prisma.event.findMany({
      where: {
        userId,
        OR: [
          { endAt: { gt: now } },
          { repeat: { not: "none" }, OR: [{ repeatUntil: null }, { repeatUntil: { gt: new Date(now.getTime() - MAX_DURATION_MS) } }] },
        ],
      },
    });
    return events
      .map((e) => withNext(e, now))
      .filter((e) => e.nextStart)
      .sort((a, b) => a.nextStart!.getTime() - b.nextStart!.getTime());
  }

  const events = await prisma.event.findMany({
    where: {
      userId,
      OR: [
        { repeat: "none", endAt: { lte: now } },
        { repeat: { not: "none" }, repeatUntil: { lte: now } },
      ],
    },
    orderBy: { startAt: "desc" },
    take: 100,
  });
  return events.map((e) => withNext(e, now)).filter((e) => !e.nextStart);
}

/** Every occurrence that overlaps [from, to), in start order. */
export async function listOccurrences(userId: string, from: Date, to: Date) {
  if (to.getTime() <= from.getTime()) throw new HttpError(400, "to must be after from");
  if (to.getTime() - from.getTime() > MAX_RANGE_DAYS * DAY_MS) throw new HttpError(400, `The range can be ${MAX_RANGE_DAYS} days at most`);

  const events = await prisma.event.findMany({
    where: {
      userId,
      startAt: { lt: to },
      OR: [{ endAt: { gt: from } }, { repeat: { not: "none" } }],
    },
  });

  return events
    .flatMap((e) => {
      const duration = e.endAt.getTime() - e.startAt.getTime();
      return occurrenceStarts(e, from, to).map((start) => ({
        ...e,
        occurrenceStart: start,
        occurrenceEnd: new Date(start.getTime() + duration),
      }));
    })
    .sort((a, b) => a.occurrenceStart.getTime() - b.occurrenceStart.getTime());
}

export async function createEvent(userId: string, input: EventInput) {
  const data = {
    userId,
    title: input.title!.trim(),
    description: input.description?.trim() || null,
    location: input.location?.trim() || null,
    color: input.color ?? "blue",
    allDay: input.allDay ?? false,
    startAt: input.startAt!,
    endAt: input.endAt!,
    timeZone: input.timeZone!,
    repeat: input.repeat ?? "none",
    interval: input.interval ?? 1,
    weekdays: input.repeat === "weekly" ? input.weekdays ?? [] : [],
    repeatUntil: input.repeat && input.repeat !== "none" ? input.repeatUntil ?? null : null,
    remindMinutes: input.remindMinutes ?? null,
  };
  assertSchedule(data);
  const now = new Date();
  const event = await prisma.event.create({ data: { ...data, notifyAt: notifyTimeAfter(data, now) } });
  return withNext(event, now);
}

async function findOwned(userId: string, id: string) {
  const event = await prisma.event.findFirst({ where: { id, userId } });
  if (!event) throw notFound("Event not found");
  return event;
}

/** Edits the whole series. The reminder is rescheduled only when the time, the rule or the reminder changes. */
export async function updateEvent(userId: string, id: string, input: EventInput) {
  const existing = await findOwned(userId, id);

  const data: Prisma.EventUncheckedUpdateInput = {};
  if (input.title !== undefined) data.title = input.title.trim();
  if (input.description !== undefined) data.description = input.description?.trim() || null;
  if (input.location !== undefined) data.location = input.location?.trim() || null;
  if (input.color !== undefined) data.color = input.color;
  if (input.allDay !== undefined) data.allDay = input.allDay;

  if (SCHEDULE_KEYS.some((k) => input[k] !== undefined)) {
    const merged = { ...existing };
    for (const k of SCHEDULE_KEYS) {
      if (input[k] !== undefined) Object.assign(merged, { [k]: input[k] });
    }
    if (merged.repeat !== "weekly") merged.weekdays = [];
    if (merged.repeat === "none") merged.repeatUntil = null;
    assertSchedule(merged);
    Object.assign(data, {
      startAt: merged.startAt,
      endAt: merged.endAt,
      timeZone: merged.timeZone,
      repeat: merged.repeat,
      interval: merged.interval,
      weekdays: merged.weekdays,
      repeatUntil: merged.repeatUntil,
      remindMinutes: merged.remindMinutes,
      notifyAt: notifyTimeAfter(merged, new Date()),
    });
  }

  const event = await prisma.event.update({ where: { id }, data });
  return withNext(event, new Date());
}

export async function deleteEvent(userId: string, id: string) {
  await prisma.event.delete({ where: { id, userId } }).catch(() => {
    throw notFound("Event not found");
  });
}
