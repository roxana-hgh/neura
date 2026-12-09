import { prisma } from "@/lib/prisma";
import { runJsonCompletion } from "@/lib/groq";
import { CAPTURE_PROMPT } from "@/modules/capture/capture.prompts";
import { createToolbox } from "@/modules/assistant/assistant.toolbox";
import type { ToolContext } from "@/modules/assistant/tools/tool.utils";
import { createTag, TAG_NAME_MAX } from "@/modules/tasks/tags.service";

/**
 * Quick capture: one short AI call sorts free text into typed items (parse); the user checks or
 * fixes them; saving (commit) runs the assistant's own create tools, with no AI at all.
 */

export const CAPTURE_KINDS = ["task", "reminder", "event", "shopping", "idea", "note"] as const;
export type CaptureKind = (typeof CAPTURE_KINDS)[number];

export interface CaptureShoppingItem {
  name: string;
  quantity?: number;
  unit?: string;
}

export interface CaptureItem {
  kind: CaptureKind;
  title: string;
  date?: string;
  time?: string;
  location?: string;
  details?: string;
  priority?: "low" | "medium" | "high";
  tag?: string;
  list?: string;
  items?: CaptureShoppingItem[];
}

export const MAX_ITEMS = 10;
const MAX_LISTS_IN_PROMPT = 8;

const DAY = /^\d{4}-\d{2}-\d{2}$/;
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;
const str = (v: unknown, max: number) =>
  typeof v === "string" && v.trim() ? v.trim().replace(/\s+/g, " ").slice(0, max) : undefined;

/** The model's output, cut down to what the review UI and commit accept. Anything odd is dropped. */
function sanitizeItem(raw: any): CaptureItem | null {
  if (!raw || typeof raw !== "object" || !CAPTURE_KINDS.includes(raw.kind)) return null;
  const items = Array.isArray(raw.items)
    ? raw.items
        .map((i: any) => {
          const name = str(i?.name, 120);
          if (!name) return null;
          const quantity = Number(i.quantity);
          return {
            name,
            ...(Number.isFinite(quantity) && quantity > 0 && quantity < 100_000 && { quantity }),
            ...(str(i.unit, 20) && { unit: str(i.unit, 20) }),
          };
        })
        .filter(Boolean)
        .slice(0, 30)
    : undefined;
  const title = str(raw.title, 200) ?? items?.map((i: CaptureShoppingItem) => i.name).join(", ").slice(0, 200);
  if (!title) return null;

  const item: CaptureItem = { kind: raw.kind, title };
  if (typeof raw.date === "string" && DAY.test(raw.date.slice(0, 10))) item.date = raw.date.slice(0, 10);
  if (typeof raw.time === "string" && TIME.test(raw.time.padStart(5, "0"))) item.time = raw.time.padStart(5, "0");
  if (str(raw.location, 200)) item.location = str(raw.location, 200);
  if (str(raw.details, 2000)) item.details = str(raw.details, 2000);
  if (["low", "medium", "high"].includes(raw.priority)) item.priority = raw.priority;
  if (str(raw.tag, TAG_NAME_MAX)) item.tag = str(raw.tag, TAG_NAME_MAX);
  if (str(raw.list, 60)) item.list = str(raw.list, 60);
  if (items?.length) item.items = items;
  if (item.kind === "shopping" && !item.items?.length) item.items = [{ name: title }];
  return item;
}

export interface ParseInput {
  text: string;
  clientDate: string;
  language?: "en" | "fa";
}

export async function parseCapture(userId: string, { text, clientDate, language }: ParseInput) {
  // the shopping list names let the model pick an existing list (a few tokens, saves a wrong new list)
  const lists = await prisma.shoppingList.findMany({
    where: { userId },
    orderBy: { position: "asc" },
    take: MAX_LISTS_IN_PROMPT,
    select: { name: true },
  });

  const userPrompt = [
    `Today: ${clientDate}`,
    language === "fa" ? "UI language: Persian" : "",
    lists.length ? `Shopping lists: ${lists.map((l) => l.name).join(", ")}` : "",
    `Text:\n"""\n${text}\n"""`,
  ]
    .filter(Boolean)
    .join("\n");

  const out: any = await runJsonCompletion({ systemPrompt: CAPTURE_PROMPT, userPrompt });
  if (out?.ask === true) return { ask: true as const, items: [] };

  const items = (Array.isArray(out?.items) ? out.items : [])
    .map(sanitizeItem)
    .filter((i: CaptureItem | null): i is CaptureItem => !!i)
    .slice(0, MAX_ITEMS);

  // nothing usable: keep the thought anyway, as an idea
  if (!items.length) return { ask: false as const, items: [{ kind: "idea" as const, title: text.slice(0, 200), details: text.length > 200 ? text : undefined }] };
  return { ask: false as const, items };
}

// ── Commit ───────────────────────────────────────────────────────────────

const DEFAULT_LIST_NAME = { en: "Groceries", fa: "خرید" };

async function defaultShoppingList(userId: string, language: "en" | "fa") {
  const first = await prisma.shoppingList.findFirst({ where: { userId }, orderBy: { position: "asc" }, select: { name: true } });
  return first?.name ?? DEFAULT_LIST_NAME[language];
}

/** Tags a new task by name, creating the tag the first time ("Read later", "Meal"). */
async function tagTask(userId: string, taskId: string, name: string) {
  const existing = await prisma.taskTag.findFirst({
    where: { userId, name: { equals: name, mode: "insensitive" } },
    select: { id: true },
  });
  const tag = existing ?? (await createTag(userId, { name, color: "purple" }));
  await prisma.task.update({ where: { id: taskId }, data: { tags: { connect: { id: tag.id } } } });
}

/** The create tool + arguments for one item. Dates and times are the user's local ones. */
function toToolCall(item: CaptureItem, ctx: ToolContext, shoppingList: string) {
  const day = item.date ?? ctx.todayKey;
  switch (item.kind) {
    case "task":
      return {
        name: "create_task",
        args: {
          title: item.title,
          ...(item.details && { description: item.details }),
          ...(item.priority && { priority: item.priority }),
          ...(item.date && { dueDate: item.date, ...(item.time && { dueTime: item.time }) }),
        },
      };
    case "reminder":
      return {
        name: "create_reminder",
        args: { title: item.title, date: day, ...(item.time && { time: item.time }), ...(item.details && { description: item.details }) },
      };
    case "event":
      return {
        name: "create_event",
        args: {
          title: item.title,
          date: day,
          ...(item.time && { time: item.time }),
          ...(item.location && { location: item.location }),
          ...(item.details && { description: item.details }),
        },
      };
    case "shopping":
      return {
        name: "add_shopping_items",
        args: { listName: item.list || shoppingList, items: item.items?.length ? item.items : [{ name: item.title }] },
      };
    case "idea":
      return { name: "add_brainstorm", args: { content: item.details ? `${item.title}\n${item.details}` : item.title } };
    case "note":
      return { name: "create_note", args: { title: item.title, content: item.details || item.title } };
  }
}

/** Saves each item on its own: one failing item (a time in the past…) doesn't stop the others. */
export async function commitCapture(ctx: ToolContext, items: CaptureItem[], language: "en" | "fa") {
  const toolbox = createToolbox(ctx, new Set());
  const needsList = items.some((i) => i.kind === "shopping" && !i.list);
  const shoppingList = needsList ? await defaultShoppingList(ctx.userId, language) : "";

  const actions = [];
  for (const item of items) {
    const { name, args } = toToolCall(item, ctx, shoppingList);
    let result: any;
    try {
      result = await toolbox.execute(name, args);
    } catch (err) {
      console.error(`[capture] ${name} failed:`, err);
      result = { error: "Couldn't save this one." };
    }
    if (item.kind === "task" && item.tag && result?.created?.id) {
      await tagTask(ctx.userId, result.created.id, item.tag).catch((err) => console.error("[capture] tag failed:", err));
    }
    actions.push({ name, args, result });
  }
  return { actions };
}
