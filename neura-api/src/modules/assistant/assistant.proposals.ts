import type { AssistantProposal, Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import {
  applyOperation, editOperation, markOverlaps, undoOperation,
} from "@/modules/assistant/assistant.operations";
import type { Operation, ProposalStatus, ToolContext } from "@/modules/assistant/assistant.types";
import { HttpError, notFound } from "@/utils/http-error";

/**
 * Proposals: changes waiting for the user. The server keeps them, so what runs on Approve is exactly
 * what was shown, and a proposal can be claimed only once at a time (no double execution).
 */

/** An approval that stopped halfway (server restart) can be taken over after this long. */
const STALE_MS = 2 * 60_000;

export const operationsOf = (p: Pick<AssistantProposal, "operations">) => p.operations as unknown as Operation[];
const toJson = (ops: Operation[]) => ops as unknown as Prisma.InputJsonValue;

/** The proposal's own status follows from its operations. */
export function proposalStatus(ops: Operation[]): ProposalStatus {
  const has = (s: Operation["status"]) => ops.some((o) => o.status === s);
  if (has("draft")) return "draft";
  const done = has("completed") || has("undone");
  if (has("failed")) return done ? "partial" : "failed";
  return done ? "completed" : "rejected";
}

export const toClientProposal = (p: AssistantProposal) => ({
  id: p.id,
  conversationId: p.conversationId,
  status: p.status as ProposalStatus,
  title: p.title,
  summary: p.summary,
  operations: operationsOf(p),
  updatedAt: p.updatedAt,
});

async function findOwned(userId: string, id: string) {
  const proposal = await prisma.assistantProposal.findFirst({ where: { id, conversation: { userId } } });
  if (!proposal) throw notFound("Proposal not found");
  return proposal;
}

/** The newest proposal still waiting for a decision in a conversation. */
export const findOpenDraft = (conversationId: string) =>
  prisma.assistantProposal.findFirst({ where: { conversationId, status: "draft" }, orderBy: { createdAt: "desc" } });

/** The last answer's proposal was turned down: what comes next is another version of it, so it's proposed again. */
export async function wasJustRejected(conversationId: string, before: Date) {
  const last = await prisma.conversationMessage.findFirst({
    where: { conversationId, role: "assistant", createdAt: { lt: before } },
    orderBy: { createdAt: "desc" },
    select: { data: true },
  });
  const id = (last?.data as { proposalId?: string } | null)?.proposalId;
  return !!id && !!(await prisma.assistantProposal.findFirst({ where: { id, status: "rejected" }, select: { id: true } }));
}

export const createProposal = (conversationId: string, title: string, summary: string | null, ops: Operation[]) =>
  prisma.assistantProposal.create({ data: { conversationId, title, summary, operations: toJson(ops), status: proposalStatus(ops) } });

/** Saves only if nobody else changed the proposal since it was read. */
export async function saveProposal(read: AssistantProposal, ops: Operation[], fields: { title?: string; summary?: string | null } = {}) {
  const { count } = await prisma.assistantProposal.updateMany({
    where: { id: read.id, updatedAt: read.updatedAt, status: { not: "executing" } },
    data: { ...fields, operations: toJson(ops), status: proposalStatus(ops) },
  });
  if (!count) throw new HttpError(409, "This proposal just changed. Check it and try again.");
  return prisma.assistantProposal.findUniqueOrThrow({ where: { id: read.id } });
}

const targets = (ops: Operation[], ids: string[] | undefined, statuses: Operation["status"][]) => {
  const unknown = ids?.find((id) => !ops.some((o) => o.id === id));
  if (unknown) throw notFound("Operation not found");
  return new Set(ops.filter((o) => (ids ? ids.includes(o.id) : true) && statuses.includes(o.status)).map((o) => o.id));
};

/**
 * Runs the approved operations (all open ones, or just `ids`), one by one, saving each outcome.
 * Failed ones can be approved again; finished ones never run twice.
 */
export async function approve(ctx: ToolContext, proposalId: string, ids?: string[]) {
  await findOwned(ctx.userId, proposalId);
  const { count } = await prisma.assistantProposal.updateMany({
    where: {
      id: proposalId,
      OR: [{ status: { not: "executing" } }, { updatedAt: { lt: new Date(Date.now() - STALE_MS) } }],
    },
    data: { status: "executing" },
  });
  if (!count) throw new HttpError(409, "These changes are already being made.");

  // read after claiming, so nothing decided here is based on an older version
  let ops = operationsOf(await prisma.assistantProposal.findUniqueOrThrow({ where: { id: proposalId } }));
  const save = (status: ProposalStatus) =>
    prisma.assistantProposal.update({ where: { id: proposalId }, data: { operations: toJson(ops), status } });
  const patch = (id: string, next: Operation) => { ops = ops.map((o) => (o.id === id ? next : o)); };

  const run = async () => {
    // left over from an approval that never finished: the outcome is unknown, so the user sees that first
    if (ops.some((o) => o.status === "executing")) {
      ops = ops.map((o) => (o.status === "executing"
        ? { ...o, status: "failed", error: { code: "interrupted", message: "This was interrupted. Check whether it was saved before trying again." } }
        : o));
      return;
    }
    // "approve all" leaves failures alone unless they are all that's left (a retry)
    const open = ops.some((o) => o.status === "draft");
    const chosen = targets(ops, ids, ids || !open ? ["draft", "failed"] : ["draft"]);
    if (!chosen.size) throw new HttpError(409, "There is nothing left to approve here.");

    ops = ops.map((o) => (chosen.has(o.id) ? { ...o, status: "approved" } : o));
    for (const id of chosen) {
      const op = ops.find((o) => o.id === id)!;
      patch(id, { ...op, status: "executing" });
      await save("executing");
      const done = await applyOperation(ctx, { ...op, overlaps: undefined }).catch((err): Operation => {
        console.error(`[assistant] operation ${op.tool} failed:`, err);
        return { ...op, status: "failed", error: { code: "invalid", message: "Something went wrong with this one." } };
      });
      patch(id, done);
    }
  };
  try {
    await run();
  } finally {
    // whatever happened, never leave the proposal claimed
    ops = ops.map((o) => (o.status === "approved" ? { ...o, status: "draft" } : o));
    await save(proposalStatus(ops));
  }
  return findOwned(ctx.userId, proposalId);
}

/** Turns down the open operations (all, or just `ids`). They can never run afterwards. */
export async function reject(userId: string, proposalId: string, ids?: string[]) {
  const read = await findOwned(userId, proposalId);
  const ops = operationsOf(read);
  const drop = targets(ops, ids, ["draft", "failed"]);
  if (!drop.size) throw new HttpError(409, "There is nothing left to reject here.");
  return saveProposal(read, ops.map((o) => (drop.has(o.id) ? { ...o, status: "rejected" as const, overlaps: undefined } : o)));
}

/** The user's own edit of one draft operation. */
export async function edit(ctx: ToolContext, proposalId: string, opId: string, patch: Record<string, any>) {
  const read = await findOwned(ctx.userId, proposalId);
  const ops = operationsOf(read);
  const op = ops.find((o) => o.id === opId);
  if (!op) throw notFound("Operation not found");
  if (op.status !== "draft" && op.status !== "failed") throw new HttpError(409, "This one can't be edited anymore.");
  const next = await editOperation(ctx, op, patch);
  const all = ops.map((o) => (o.id === opId ? next : o));
  await markOverlaps(ctx, all);
  return saveProposal(read, all);
}

/** Takes one finished operation back. */
export async function undo(ctx: ToolContext, proposalId: string, opId: string) {
  const read = await findOwned(ctx.userId, proposalId);
  const ops = operationsOf(read);
  const op = ops.find((o) => o.id === opId);
  if (!op) throw notFound("Operation not found");
  if (op.status !== "completed" || !op.undo) throw new HttpError(409, "This can't be undone.");
  await undoOperation(ctx, op.undo, op.args.subtasks?.length);
  return saveProposal(read, ops.map((o) => (o.id === opId ? { ...o, status: "undone" as const, undo: undefined } : o)));
}

const MAX_DESCRIBED = 8;

/** One line for the model's history, so it knows what became of its proposal. */
export function describeOutcome(p: Pick<AssistantProposal, "title" | "operations">) {
  const counts = new Map<string, number>();
  for (const o of operationsOf(p)) counts.set(o.status, (counts.get(o.status) ?? 0) + 1);
  const label: Record<string, string> = { draft: "waiting for approval, not saved", completed: "applied", rejected: "rejected by the user", failed: "failed", undone: "undone" };
  // what it held, so "make it 30 minutes instead" still has something to refer to
  const items = operationsOf(p).slice(0, MAX_DESCRIBED).map((o) => {
    const { date, dueDate, time, dueTime, endTime } = o.args;
    const when = [date ?? dueDate, [time ?? dueTime, endTime].filter(Boolean).join("-")].filter(Boolean).join(" ");
    return `${o.tool} "${o.args.title ?? o.title}"${when && ` ${when}`} (${label[o.status] ?? o.status}${o.error ? `: ${o.error.message}` : ""})`;
  });
  return `[Proposal "${p.title}": ${[...counts].map(([s, n]) => `${n} ${label[s] ?? s}`).join(", ")}. ${items.join("; ")}]`;
}
