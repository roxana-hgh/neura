import type { Request, Response } from "express";
import { z } from "zod";
import { AssistantBusyError } from "@/lib/groq";
import * as capture from "@/modules/capture/capture.service";
import { CAPTURE_KINDS, MAX_ITEMS } from "@/modules/capture/capture.service";
import { isValidTimeZone } from "@/modules/reminders/reminders.utils";
import { dayKey as dayKeyOf } from "@/utils/date";
import { dayKey, parse, timeOfDay } from "@/utils/validate";

const language = z.enum(["en", "fa"]).optional().catch(undefined);

const parseBody = z.object({
  text: z.string({ error: "is required" }).trim().min(1, "is required").max(2000, "must be 2000 characters or less"),
  // "Wednesday, 2026-12-09 14:30": the weekday helps the model with "on Friday"
  clientDate: z.string().max(60).optional().catch(undefined),
  language,
});

const shoppingItem = z.object({
  name: z.string().trim().min(1).max(120),
  quantity: z.number().positive().max(99_999).optional(),
  unit: z.string().trim().max(20).optional(),
});

const captureItem = z.object({
  kind: z.enum(CAPTURE_KINDS),
  title: z.string({ error: "is required" }).trim().min(1, "is required").max(200, "must be 200 characters or less"),
  date: dayKey.optional(),
  time: timeOfDay.optional(),
  location: z.string().trim().max(200).optional(),
  details: z.string().trim().max(2000).optional(),
  priority: z.enum(["low", "medium", "high"]).optional(),
  tag: z.string().trim().max(30).optional(),
  list: z.string().trim().max(60).optional(),
  items: z.array(shoppingItem).max(30).optional(),
});

const commitBody = z.object({
  items: z.array(captureItem).min(1, "is required").max(MAX_ITEMS),
  clientDate: dayKey.optional().catch(undefined),
  timeZone: z.string().max(64).optional().catch(undefined),
  language,
});

/** Busy models: same 503 shape as the assistant, so the client handles both alike. */
function sendBusy(res: Response, err: AssistantBusyError) {
  res.set("Retry-After", String(err.retryAfterSec));
  res.status(503).json({
    error: "busy",
    message: "The assistant is a bit busy right now. Try again in a moment.",
    retryAfterSec: err.retryAfterSec,
  });
}

// POST /api/capture/parse  { text, clientDate?, language? } → { ask, items }
export async function parseCapture(req: Request, res: Response) {
  const body = parse(parseBody, req.body);
  try {
    res.json(await capture.parseCapture(req.userId!, {
      text: body.text,
      clientDate: body.clientDate ?? dayKeyOf(new Date()),
      language: body.language,
    }));
  } catch (err) {
    if (err instanceof AssistantBusyError) return sendBusy(res, err);
    throw err;
  }
}

// POST /api/capture/commit  { items, clientDate?, timeZone?, language? } → { actions }
export async function commitCapture(req: Request, res: Response) {
  const body = parse(commitBody, req.body);
  const ctx = {
    userId: req.userId!,
    todayKey: body.clientDate ?? dayKeyOf(new Date()),
    timeZone: isValidTimeZone(body.timeZone) ? body.timeZone : "UTC",
  };
  res.json(await capture.commitCapture(ctx, body.items, body.language ?? "en"));
}
