import type { NextFunction, Request, Response } from "express";
import { z } from "zod";
import { AssistantBusyError } from "@/lib/groq";
import { briefDay } from "@/modules/assistant/assistant.briefing";
import * as conversations from "@/modules/assistant/assistant.conversations";
import * as proposals from "@/modules/assistant/assistant.proposals";
import * as assistant from "@/modules/assistant/assistant.service";
import { REFERENCE_TYPES, toolContext } from "@/modules/assistant/assistant.service";
import type { RunEvent } from "@/modules/assistant/assistant.types";
import { HttpError } from "@/utils/http-error";
import { id, parse, requiredText } from "@/utils/validate";

type IdParams = { id: string };

/** The browser's day, time and zone. */
const clock = {
  clientDate: z.string().max(40).optional().catch(undefined),
  timeZone: z.string().max(64).optional().catch(undefined),
};
// the app's UI language: quick actions have no typed text to infer the reply language from
const language = z.enum(["en", "fa"]).optional().catch(undefined);
const clientId = z.string({ error: "is required" }).regex(/^[\w-]{8,64}$/, "must be an id");

const busyBody = (err: AssistantBusyError) => ({
  error: "busy",
  message: "The assistant is a bit busy right now. Try again in a moment.",
  retryAfterSec: err.retryAfterSec,
});

const briefBody = z.object({ mode: z.literal("daily_plan"), nextTaskId: id.optional(), ...clock, language });

// POST /api/assistant  { mode: "daily_plan", nextTaskId? } → { summary }: the dashboard's briefing
export async function postBriefing(req: Request, res: Response) {
  const request = parse(briefBody, req.body);
  try {
    res.json(await briefDay(req.userId!, request));
  } catch (err) {
    if (err instanceof AssistantBusyError) {
      res.set("Retry-After", String(err.retryAfterSec));
      return res.status(503).json(busyBody(err));
    }
    console.error("Assistant error:", err);
    res.status(500).json({ error: "Failed to generate response" });
  }
}

const runBody = z.object({
  runId: clientId,
  messageId: clientId,
  conversationId: id.optional(),
  mode: z.string().max(40).default("custom"),
  question: requiredText(4000),
  // types and ids are filtered again by safeReferences
  references: z.array(z.object({ id: z.string().max(64), title: z.string().max(300), type: z.enum(REFERENCE_TYPES) })).max(20).optional(),
  ...clock,
  language,
});

/**
 * POST /api/assistant/stream → NDJSON, one RunEvent per line. Losing the connection doesn't stop the
 * turn: its answer is stored and shows up when the conversation is opened again. Stopping is explicit.
 */
export async function postStream(req: Request, res: Response, next: NextFunction) {
  const request = parse(runBody, req.body);
  const emit = (event: RunEvent) => {
    if (res.writableEnded || res.destroyed) return;
    if (!res.headersSent) {
      res.set({ "Content-Type": "application/x-ndjson; charset=utf-8", "Cache-Control": "no-cache, no-transform", "X-Accel-Buffering": "no" });
    }
    res.write(`${JSON.stringify(event)}\n`);
  };
  try {
    await assistant.runTurn(req.userId!, request, emit);
  } catch (err) {
    // before the first event an ordinary error response still works
    if (!res.headersSent) return next(err);
    console.error("Assistant error:", err);
    emit({ type: "error", error: "failed", message: null });
  }
  res.end();
}

// POST /api/assistant/runs/:id/cancel
export function cancelRun(req: Request<IdParams>, res: Response) {
  res.json({ cancelled: assistant.cancelRun(req.userId!, req.params.id) });
}

const captureBody = z.object({ messageId: clientId, conversationId: id.optional(), text: requiredText(2000), clientDate: z.string().max(40), language });

// POST /api/assistant/capture: quick capture inside a conversation
export async function postCapture(req: Request, res: Response) {
  const body = parse(captureBody, req.body);
  try {
    res.json(await assistant.captureInChat(req.userId!, body));
  } catch (err) {
    if (!(err instanceof AssistantBusyError)) throw err;
    res.set("Retry-After", String(err.retryAfterSec));
    res.status(503).json(busyBody(err));
  }
}

// ── Conversations ────────────────────────────────────────────────────────

export async function listConversations(req: Request, res: Response) {
  const { q } = parse(z.object({ q: z.string().max(100).optional() }), req.query);
  res.json(await conversations.listConversations(req.userId!, q));
}

export async function getConversation(req: Request<IdParams>, res: Response) {
  res.json(await conversations.getConversation(req.userId!, req.params.id));
}

export async function deleteConversation(req: Request<IdParams>, res: Response) {
  await conversations.deleteConversation(req.userId!, req.params.id);
  res.status(204).end();
}

// PUT /conversations/:id/excluded  { ids }: records this conversation may not use
export async function setExcluded(req: Request<IdParams>, res: Response) {
  const { ids } = parse(z.object({ ids: z.array(id).max(200) }), req.body);
  await conversations.setExcluded(req.userId!, req.params.id, [...new Set(ids)]);
  res.status(204).end();
}

const captureState = z.object({
  status: z.enum(["review", "saved", "cancelled"]),
  items: z.array(z.record(z.string(), z.unknown())).max(20),
  saved: z.array(z.record(z.string(), z.unknown())).max(50).optional(),
}).refine((v) => JSON.stringify(v).length < 60_000, "capture is too large");

// PUT /messages/:id/capture
export async function setCapture(req: Request<IdParams>, res: Response) {
  await conversations.setCapture(req.userId!, req.params.id, parse(captureState, req.body));
  res.status(204).end();
}

const clockBody = z.object(clock);

// POST /messages/:id/actions/:index/undo
export async function undoAction(req: Request<IdParams & { index: string }>, res: Response) {
  const index = Number(req.params.index);
  if (!Number.isInteger(index) || index < 0) throw new HttpError(400, "Invalid action");
  res.json(await conversations.undoAction(toolContext(req.userId!, parse(clockBody, req.body)), req.params.id, index));
}

// ── Proposals ────────────────────────────────────────────────────────────

const decisionBody = z.object({ ids: z.array(z.string().max(10)).min(1).max(50).optional(), ...clock });

// POST /proposals/:id/approve  { ids? }: runs those operations (default: every open one)
export async function approve(req: Request<IdParams>, res: Response) {
  const body = parse(decisionBody, req.body);
  res.json(proposals.toClientProposal(await proposals.approve(toolContext(req.userId!, body), req.params.id, body.ids)));
}

// POST /proposals/:id/reject  { ids? }
export async function reject(req: Request<IdParams>, res: Response) {
  const { ids } = parse(decisionBody, req.body);
  res.json(proposals.toClientProposal(await proposals.reject(req.userId!, req.params.id, ids)));
}

const editBody = z.object({
  args: z.record(z.string().max(30), z.union([z.string().max(8000), z.number(), z.null()], { error: "must be text" })),
  ...clock,
});

// PATCH /proposals/:id/operations/:opId  { args }
export async function editOperation(req: Request<IdParams & { opId: string }>, res: Response) {
  const body = parse(editBody, req.body);
  const ctx = toolContext(req.userId!, body);
  res.json(proposals.toClientProposal(await proposals.edit(ctx, req.params.id, req.params.opId, body.args)));
}

// POST /proposals/:id/operations/:opId/undo
export async function undoOperation(req: Request<IdParams & { opId: string }>, res: Response) {
  const ctx = toolContext(req.userId!, parse(clockBody, req.body));
  res.json(proposals.toClientProposal(await proposals.undo(ctx, req.params.id, req.params.opId)));
}
