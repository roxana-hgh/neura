import type { ConversationMessage, Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { describeOutcome, toClientProposal } from "@/modules/assistant/assistant.proposals";
import { undoOperation } from "@/modules/assistant/assistant.operations";
import type { MessageData, ToolContext } from "@/modules/assistant/assistant.types";
import { clip } from "@/modules/assistant/tools/tool.utils";
import { HttpError, notFound } from "@/utils/http-error";

/** Conversation history: what was said and done. Separate from notes, which hold what the user chose to keep. */

const MAX_LISTED = 100;
const MAX_MESSAGES = 200;
const HISTORY_TURNS = 6;

export const dataOf = (m: Pick<ConversationMessage, "data">) => (m.data ?? {}) as unknown as MessageData;
export const toData = (data: MessageData) => data as unknown as Prisma.InputJsonValue;

export const toClientMessage = (m: ConversationMessage) => ({
  id: m.id,
  role: m.role as "user" | "assistant",
  content: m.content,
  createdAt: m.createdAt,
  ...dataOf(m),
});

export async function listConversations(userId: string, query?: string) {
  const q = query?.trim();
  const rows = await prisma.conversation.findMany({
    where: {
      userId,
      ...(q
        ? { OR: [{ title: { contains: q, mode: "insensitive" } }, { messages: { some: { content: { contains: q, mode: "insensitive" } } } }] }
        : { messages: { some: {} } }),
    },
    orderBy: { updatedAt: "desc" },
    take: MAX_LISTED,
    select: { id: true, title: true, updatedAt: true, messages: { orderBy: { createdAt: "desc" }, take: 1, select: { content: true } } },
  });
  return rows.map(({ messages, ...c }) => ({ ...c, preview: clip((messages[0]?.content ?? "").replace(/[*_#`]/g, "").replace(/\s+/g, " "), 90) }));
}

export async function findConversation(userId: string, id: string) {
  const conversation = await prisma.conversation.findFirst({ where: { id, userId } });
  if (!conversation) throw notFound("Conversation not found");
  return conversation;
}

export async function getConversation(userId: string, id: string) {
  const { excludedIds, title, updatedAt } = await findConversation(userId, id);
  const [messages, proposals] = await Promise.all([
    prisma.conversationMessage.findMany({ where: { conversationId: id }, orderBy: { createdAt: "desc" }, take: MAX_MESSAGES }),
    prisma.assistantProposal.findMany({ where: { conversationId: id }, orderBy: { createdAt: "asc" } }),
  ]);
  return { id, title, updatedAt, excludedIds, messages: messages.reverse().map(toClientMessage), proposals: proposals.map(toClientProposal) };
}

export async function deleteConversation(userId: string, id: string) {
  await findConversation(userId, id);
  await prisma.conversation.delete({ where: { id } });
}

/** Records the user doesn't want used in this conversation. */
export async function setExcluded(userId: string, id: string, excludedIds: string[]) {
  await findConversation(userId, id);
  await prisma.conversation.update({ where: { id }, data: { excludedIds } });
}

export const titleFrom = (text: string) => clip(text.replace(/\s+/g, " ").trim(), 48) || "…";

export const createConversation = (userId: string, text: string) =>
  prisma.conversation.create({ data: { userId, title: titleFrom(text) } });

/** Adds a message and moves the conversation to the top of the history. */
export async function addMessage(conversationId: string, message: { id?: string; role: "user" | "assistant"; content: string; data?: MessageData }) {
  const [created] = await prisma.$transaction([
    prisma.conversationMessage.create({
      data: { id: message.id, conversationId, role: message.role, content: message.content, ...(message.data && { data: toData(message.data) }) },
    }),
    prisma.conversation.update({ where: { id: conversationId }, data: { updatedAt: new Date() } }),
  ]);
  return created;
}

/** What earlier turns say to the model: words, what was changed, and what became of proposals. */
export async function historyBefore(conversationId: string, before: Date) {
  const rows = await prisma.conversationMessage.findMany({
    where: { conversationId, createdAt: { lt: before } },
    orderBy: { createdAt: "desc" },
    take: HISTORY_TURNS + 4, // failed replies are dropped below
  });
  const proposalIds = rows.map((m) => dataOf(m).proposalId).filter((id): id is string => !!id);
  const proposals = await prisma.assistantProposal.findMany({ where: { id: { in: proposalIds } } });

  return rows
    .filter((m) => !dataOf(m).error)
    .slice(0, HISTORY_TURNS)
    .reverse()
    .map((m) => {
      const data = dataOf(m);
      const proposal = proposals.find((p) => p.id === data.proposalId);
      const saved = (data.capture?.saved ?? []).map((a) => a?.result?.created?.title ?? a?.result?.updated?.title).filter(Boolean);
      const parts = [
        clip(m.content, 500),
        proposal && describeOutcome(proposal),
        data.cancelled && "[Stopped by the user]",
        saved.length && `[Saved: ${saved.join("; ")}]`,
      ].filter(Boolean);
      return { role: m.role, content: parts.join(" ") };
    })
    .filter((t) => t.content);
}

async function findMessage(userId: string, id: string) {
  const message = await prisma.conversationMessage.findFirst({ where: { id, conversation: { userId } } });
  if (!message) throw notFound("Message not found");
  return message;
}

/** Quick capture cards inside the chat: edits, then what was saved. */
export async function setCapture(userId: string, messageId: string, capture: NonNullable<MessageData["capture"]>) {
  const message = await findMessage(userId, messageId);
  const data = dataOf(message);
  if (!data.capture) throw notFound("Capture not found");
  await prisma.conversationMessage.update({ where: { id: messageId }, data: { data: toData({ ...data, capture }) } });
}

/** Takes back a change the assistant made directly. */
export async function undoAction(ctx: ToolContext, messageId: string, index: number) {
  const message = await findMessage(ctx.userId, messageId);
  const data = dataOf(message);
  const action = data.actions?.[index];
  if (!action?.undo || action.undone) throw new HttpError(409, "This can't be undone.");
  await undoOperation(ctx, action.undo, action.args?.subtasks?.length);
  const actions = data.actions!.map((a, i) => (i === index ? { ...a, undone: true, undo: undefined } : a));
  return toClientMessage(
    await prisma.conversationMessage.update({ where: { id: messageId }, data: { data: toData({ ...data, actions }) } }),
  );
}
