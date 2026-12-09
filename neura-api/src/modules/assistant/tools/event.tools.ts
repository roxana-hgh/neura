import { TZDate } from "@date-fns/tz";
import { addDays, addMinutes, format, parseISO } from "date-fns";
import { prisma } from "@/lib/prisma";
import { parseBody } from "@/modules/events/events.controller";
import * as events from "@/modules/events/events.service";
import { MAX_RANGE_DAYS } from "@/modules/events/events.service";
import { REPEATS, zonedTime } from "@/modules/reminders/reminders.utils";
import { localMoment } from "@/modules/assistant/tools/reminder.tools";
import { dayArg, localDateTime, type ToolContext } from "@/modules/assistant/tools/tool.utils";
import { HttpError, notFound } from "@/utils/http-error";

/** Assistant tools for events (appointments). The model works in the user's local time; the service stores UTC. */

const MAX_LISTED = 40;
const DEFAULT_DAYS = 14;
const DEFAULT_MINUTES = 60;
const DEFAULT_REMIND = 30;
const DAY_MS = 86_400_000;

const FIELDS = {
  title: { type: "string" },
  date: { type: "string", description: "Start day, yyyy-MM-dd." },
  time: { type: "string", description: "Start, HH:mm local. Omit for an all-day event." },
  endTime: { type: "string", description: "HH:mm. Default: 1 hour after the start." },
  endDate: { type: "string", description: "Only if it ends on a later day." },
  location: { type: "string" },
  description: { type: "string" },
  remindMinutes: { type: "integer", description: "Push this many minutes before (0–1440), -1 = none. Default 30." },
  repeat: { type: "string", enum: REPEATS },
  interval: { type: "integer" },
  weekdays: { type: "array", items: { type: "integer" }, description: "Weekly only. 0 = Sunday … 6 = Saturday." },
  repeatUntil: { type: "string", description: "yyyy-MM-dd" },
};

export const EVENT_TOOLS = [
  {
    functionDeclarations: [
      {
        name: "list_events",
        description: "Events (appointments, meetings, plans) between two days, each occurrence in local time. Default: the next 14 days.",
        parameters: {
          type: "object",
          properties: { from: { type: "string", description: "yyyy-MM-dd" }, to: { type: "string", description: "yyyy-MM-dd" } },
        },
      },
      {
        name: "create_event",
        description: "Add an event: something at a time, often with a place (doctor, interview, coffee with a friend).",
        parameters: { type: "object", properties: FIELDS, required: ["title", "date"] },
      },
      {
        name: "update_event",
        description: "Edit or move an event (the whole series if it repeats). A new start keeps its length.",
        parameters: { type: "object", properties: { eventId: { type: "string" }, ...FIELDS }, required: ["eventId"] },
      },
      {
        name: "delete_event",
        description: "Delete an event (all occurrences).",
        parameters: { type: "object", properties: { eventId: { type: "string" } }, required: ["eventId"] },
      },
    ],
  },
];

export async function executeEventTool(name: string, args: any, ctx: ToolContext) {
  switch (name) {
    case "list_events": return listEvents(args, ctx);
    case "create_event": return createEvent(args, ctx);
    case "update_event": return updateEvent(args, ctx);
    case "delete_event": return deleteEvent(args, ctx);
    default: return { error: `Unknown tool: ${name}` };
  }
}

const nextDay = (day: string) => format(addDays(parseISO(day), 1), "yyyy-MM-dd");
const midnight = (day: string, timeZone: string) => zonedTime(day, 0, 0, timeZone);

/** "Dec 12, 17:00" or "Dec 12" for all-day. */
const whenLabel = (date: Date, allDay: boolean, timeZone: string) =>
  format(new TZDate(date.getTime(), timeZone), allDay ? "MMM d" : "MMM d, HH:mm");

/** Optional fields shared by create and update, in the REST body's names. */
function extraBody(args: any, timeZone: string) {
  const body: Record<string, unknown> = {};
  if (args.title !== undefined) body.title = args.title;
  if (args.description !== undefined) body.description = args.description || null;
  if (args.location !== undefined) body.location = args.location || null;
  if (args.remindMinutes !== undefined) body.remind_minutes = args.remindMinutes === null || args.remindMinutes < 0 ? null : args.remindMinutes;
  if (args.repeat !== undefined) body.repeat = args.repeat;
  if (args.interval !== undefined) body.interval = args.interval;
  if (args.weekdays !== undefined) body.weekdays = args.weekdays;
  if (args.repeatUntil !== undefined) {
    body.repeat_until = args.repeatUntil ? zonedTime(dayArg(args.repeatUntil, "repeatUntil"), 23, 59, timeZone).toISOString() : null;
  }
  return body;
}

/** Timed end: endTime on endDate (or the start day, rolling past midnight), else start + minutes. */
function timedEnd(args: any, startDay: string, start: Date, minutes: number, timeZone: string) {
  if (args.endTime === undefined) return addMinutes(start, minutes);
  const end = localMoment(args.endDate ? dayArg(args.endDate, "endDate") : startDay, args.endTime, timeZone);
  // "22:00 to 01:00" ends the next day
  return !args.endDate && end.getTime() <= start.getTime() ? addDays(end, 1) : end;
}

async function listEvents(args: any, { userId, todayKey, timeZone }: ToolContext) {
  const fromDay = args.from ? dayArg(args.from, "from") : todayKey;
  const toDay = args.to ? dayArg(args.to, "to") : format(addDays(parseISO(fromDay), DEFAULT_DAYS - 1), "yyyy-MM-dd");
  const from = midnight(fromDay, timeZone);
  const to = midnight(nextDay(toDay), timeZone);
  if (to.getTime() - from.getTime() > MAX_RANGE_DAYS * DAY_MS) throw new HttpError(400, `The range can be ${MAX_RANGE_DAYS} days at most`);

  const list = await events.listOccurrences(userId, from, to);
  return {
    events: list.slice(0, MAX_LISTED).map((o) => ({
      id: o.id,
      title: o.title,
      start: o.allDay ? localDateTime(o.occurrenceStart, o.timeZone).slice(0, 10) : localDateTime(o.occurrenceStart, o.timeZone),
      end: o.allDay ? localDateTime(new Date(o.occurrenceEnd.getTime() - 1), o.timeZone).slice(0, 10) : localDateTime(o.occurrenceEnd, o.timeZone),
      allDay: o.allDay || undefined,
      location: o.location ?? undefined,
      repeat: o.repeat === "none" ? undefined : o.repeat,
    })),
    total: list.length,
  };
}

async function createEvent(args: any, { userId, timeZone }: ToolContext) {
  const day = dayArg(args.date, "date");
  const allDay = !args.time;
  let start: Date;
  let end: Date;
  if (allDay) {
    start = midnight(day, timeZone);
    end = midnight(nextDay(args.endDate ? dayArg(args.endDate, "endDate") : day), timeZone);
  } else {
    start = localMoment(day, args.time, timeZone);
    end = timedEnd(args, day, start, DEFAULT_MINUTES, timeZone);
  }

  const event = await events.createEvent(userId, parseBody({
    remind_minutes: allDay ? null : DEFAULT_REMIND,
    ...extraBody(args, timeZone),
    title: args.title,
    all_day: allDay,
    start_at: start.toISOString(),
    end_at: end.toISOString(),
    time_zone: timeZone,
  }, true));

  return { created: { id: event.id, title: event.title, meta: whenLabel(event.startAt, event.allDay, event.timeZone) } };
}

async function updateEvent(args: any, { userId }: ToolContext) {
  const existing = await prisma.event.findFirst({ where: { id: args.eventId, userId } });
  if (!existing) throw notFound("Event not found");
  const zone = existing.timeZone;
  const body = extraBody(args, zone);

  const moved = ["date", "time", "endTime", "endDate"].some((k) => args[k] !== undefined);
  if (moved) {
    const [oldDay, oldTime] = localDateTime(existing.startAt, zone).split(" ");
    const length = existing.endAt.getTime() - existing.startAt.getTime();
    const day = args.date ? dayArg(args.date, "date") : oldDay;
    // a time makes it timed; a timed event stays timed
    const allDay = existing.allDay && args.time === undefined && args.endTime === undefined;
    let start: Date;
    let end: Date;
    if (allDay) {
      start = midnight(day, zone);
      const spanDays = Math.max(1, Math.round(length / DAY_MS));
      end = args.endDate
        ? midnight(nextDay(dayArg(args.endDate, "endDate")), zone)
        : midnight(format(addDays(parseISO(day), spanDays), "yyyy-MM-dd"), zone);
    } else {
      start = localMoment(day, args.time ?? (existing.allDay ? "09:00" : oldTime), zone);
      end = timedEnd(args, day, start, existing.allDay ? DEFAULT_MINUTES : Math.round(length / 60_000), zone);
    }
    Object.assign(body, { all_day: allDay, start_at: start.toISOString(), end_at: end.toISOString(), time_zone: zone });
  }

  const event = await events.updateEvent(userId, existing.id, parseBody(body, false));
  return { updated: { id: event.id, title: event.title, meta: whenLabel(event.nextStart ?? event.startAt, event.allDay, zone) } };
}

async function deleteEvent({ eventId }: any, { userId }: ToolContext) {
  const existing = await prisma.event.findFirst({ where: { id: eventId, userId }, select: { title: true } });
  if (!existing) throw notFound("Event not found");
  await events.deleteEvent(userId, eventId);
  return { deleted: { id: eventId, title: existing.title } };
}
