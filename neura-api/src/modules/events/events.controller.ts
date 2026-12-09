import type { Request, Response } from "express";
import { z } from "zod";
import * as eventsService from "@/modules/events/events.service";
import { EVENT_VIEWS, type EventInput } from "@/modules/events/events.service";
import { REPEATS } from "@/modules/reminders/reminders.utils";
import { COLORS, dateTime, has, optionalText, parse, requiredText, timeZone } from "@/utils/validate";

type IdParams = { id: string };

/** Every field optional; `parseBody` decides which ones are required and which were sent. */
const eventBody = z.object({
  title: requiredText(200),
  description: optionalText(2000),
  location: optionalText(200),
  color: z.enum(COLORS, { error: "Invalid color" }),
  all_day: z.boolean({ error: "must be true or false" }),
  start_at: dateTime,
  end_at: dateTime,
  time_zone: timeZone,
  repeat: z.enum(REPEATS, { error: "Invalid repeat" }),
  interval: z.number({ error: "must be 1–365" }).int("must be 1–365").min(1, "must be 1–365").max(365, "must be 1–365"),
  weekdays: z.array(z.number().int().min(0).max(6), { error: "must be numbers 0–6" }).max(7)
    .transform((days) => [...new Set(days)].sort()),
  repeat_until: z.union([dateTime, z.null()], { error: "must be an ISO date-time or null" }),
  // up to a day ahead, so a push always belongs to the occurrence right after it
  remind_minutes: z.union([z.number().int().min(0).max(1440), z.null()], { error: "must be 0–1440 or null" }),
}).partial();

/** The snake_case body as an EventInput; only keys that were sent are set. Throws 400 on invalid values. */
export function parseBody(body: Record<string, unknown>, isCreate: boolean): EventInput {
  const schema = isCreate
    ? eventBody.extend({ title: requiredText(200), start_at: dateTime, end_at: dateTime, time_zone: timeZone })
    : eventBody;
  const b = parse(schema, body);
  const input: EventInput = {};

  if (b.title !== undefined) input.title = b.title;
  if (has(body, "description")) input.description = b.description ?? null;
  if (has(body, "location")) input.location = b.location ?? null;
  if (b.color !== undefined) input.color = b.color;
  if (b.all_day !== undefined) input.allDay = b.all_day;
  if (b.start_at !== undefined) input.startAt = b.start_at;
  if (b.end_at !== undefined) input.endAt = b.end_at;
  if (b.time_zone !== undefined) input.timeZone = b.time_zone;
  if (b.repeat !== undefined) input.repeat = b.repeat;
  if (b.interval !== undefined) input.interval = b.interval;
  if (b.weekdays !== undefined) input.weekdays = b.weekdays;
  if (has(body, "repeat_until")) input.repeatUntil = b.repeat_until ?? null;
  if (has(body, "remind_minutes")) input.remindMinutes = b.remind_minutes ?? null;
  return input;
}

const listQuery = z.object({ view: z.enum(EVENT_VIEWS, { error: "Invalid view" }).default("upcoming") });

const calendarQuery = z.object({ from: dateTime, to: dateTime });

// GET /api/events?view=upcoming|past
export async function listEvents(req: Request, res: Response) {
  const { view } = parse(listQuery, req.query);
  res.json(await eventsService.listEvents(req.userId!, view));
}

// GET /api/events/calendar?from=<ISO>&to=<ISO>  (every occurrence in the range)
export async function listOccurrences(req: Request, res: Response) {
  const { from, to } = parse(calendarQuery, req.query);
  res.json(await eventsService.listOccurrences(req.userId!, from, to));
}

// POST /api/events  { title, start_at, end_at, time_zone, all_day?, description?, location?, color?,
//                     repeat?, interval?, weekdays?, repeat_until?, remind_minutes? }
export async function createEvent(req: Request, res: Response) {
  res.status(201).json(await eventsService.createEvent(req.userId!, parseBody(req.body ?? {}, true)));
}

// PATCH /api/events/:id  (any subset of the create fields; applies to the whole series)
export async function updateEvent(req: Request<IdParams>, res: Response) {
  res.json(await eventsService.updateEvent(req.userId!, req.params.id, parseBody(req.body ?? {}, false)));
}

// DELETE /api/events/:id
export async function deleteEvent(req: Request<IdParams>, res: Response) {
  await eventsService.deleteEvent(req.userId!, req.params.id);
  res.status(204).send();
}
