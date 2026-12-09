import { prisma } from "@/lib/prisma";
import * as shopping from "@/modules/shopping/shopping.service";
import { itemFields, itemPatch } from "@/modules/shopping/shopping.controller";
import { clip, requiredText, type ToolContext } from "@/modules/assistant/tools/tool.utils";
import { HttpError, notFound } from "@/utils/http-error";
import { parse } from "@/utils/validate";

/** Assistant tools for shopping lists ("Groceries", "Shoes"). */

const MAX_LISTED_ITEMS = 60;

export const SHOPPING_TOOLS = [
  {
    functionDeclarations: [
      {
        name: "list_shopping",
        description: "Shopping lists with counts; pass listId or listName to get that list's items.",
        parameters: {
          type: "object",
          properties: { listId: { type: "string" }, listName: { type: "string" } },
        },
      },
      {
        name: "add_shopping_items",
        description:
          "Add items to a shopping list (by listId or listName; a missing name creates the list). Same open item = quantity grows.",
        parameters: {
          type: "object",
          properties: {
            listId: { type: "string" },
            listName: { type: "string" },
            items: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  name: { type: "string" },
                  quantity: { type: "number" },
                  unit: { type: "string" },
                  category: { type: "string", description: "Aisle, e.g. Dairy." },
                  price: { type: "number", description: "Estimated line price." },
                  note: { type: "string" },
                },
                required: ["name"],
              },
            },
          },
          required: ["items"],
        },
      },
      {
        name: "update_shopping_item",
        description: "Change an item: mark bought (checked), rename, quantity, unit, category, price, note.",
        parameters: {
          type: "object",
          properties: {
            itemId: { type: "string" },
            checked: { type: "boolean" },
            name: { type: "string" },
            quantity: { type: "number" },
            unit: { type: "string" },
            category: { type: "string" },
            price: { type: "number" },
            note: { type: "string" },
          },
          required: ["itemId"],
        },
      },
      {
        name: "delete_shopping_item",
        description: "Remove an item from its list.",
        parameters: { type: "object", properties: { itemId: { type: "string" } }, required: ["itemId"] },
      },
    ],
  },
];

export async function executeShoppingTool(name: string, args: any, ctx: ToolContext) {
  switch (name) {
    case "list_shopping":
      return listShopping(args, ctx);
    case "add_shopping_items":
      return addShoppingItems(args, ctx);
    case "update_shopping_item":
      return updateShoppingItem(args, ctx);
    case "delete_shopping_item":
      return deleteShoppingItem(args, ctx);
    default:
      return { error: `Unknown tool: ${name}` };
  }
}

/** A list by id, or by name (case-insensitive). */
async function findList(userId: string, listId?: unknown, listName?: unknown) {
  if (typeof listId === "string" && listId) {
    const list = await prisma.shoppingList.findFirst({ where: { id: listId, userId } });
    if (!list) throw notFound("Shopping list not found");
    return list;
  }
  if (typeof listName === "string" && listName.trim()) {
    return prisma.shoppingList.findFirst({
      where: { userId, name: { equals: listName.trim(), mode: "insensitive" } },
    });
  }
  return null;
}

const describeItem = (i: { name: string; quantity: number | null; unit: string | null }) =>
  [i.quantity ?? "", i.unit ?? "", i.name].filter((p) => p !== "").join(" ");

async function listShopping({ listId, listName }: any, { userId }: ToolContext) {
  const found = await findList(userId, listId, listName);
  if (!found) {
    if (listName) throw notFound(`No shopping list named "${listName}"`);
    const lists = await shopping.listLists(userId);
    return {
      lists: lists.map((l) => ({
        id: l.id,
        name: l.name,
        items: l.itemCount,
        bought: l.checkedCount,
        stillNeeded: l.preview,
      })),
    };
  }
  const list = await shopping.getList(userId, found.id);
  return {
    list: { id: list.id, name: list.name, items: list.itemCount, bought: list.checkedCount, total: list.total || undefined },
    items: list.items.slice(0, MAX_LISTED_ITEMS).map((i) => ({
      id: i.id,
      name: i.name,
      quantity: i.quantity ?? undefined,
      unit: i.unit ?? undefined,
      category: i.category ?? undefined,
      price: i.price ?? undefined,
      note: i.note ? clip(i.note, 100) : undefined,
      bought: i.checked || undefined,
    })),
  };
}

async function addShoppingItems({ listId, listName, items }: any, { userId }: ToolContext) {
  if (!Array.isArray(items) || !items.length) throw new HttpError(400, "items is required");
  let list = await findList(userId, listId, listName);
  if (!list) {
    if (!listName) throw new HttpError(400, "Give listId or listName");
    list = await shopping.createList(userId, { name: requiredText(listName, "listName", 60) });
  }
  const parsed = items.map((item: unknown) => parse(itemFields, item));
  const added = await shopping.addItems(userId, list.id, parsed);
  return {
    updated: {
      id: list.id,
      title: list.name,
      meta: clip(added.map(describeItem).join(", "), 120),
    },
  };
}

async function updateShoppingItem({ itemId, ...fields }: any, { userId }: ToolContext) {
  if (typeof itemId !== "string" || !itemId) throw new HttpError(400, "itemId is required");
  const item = await shopping.updateItem(userId, itemId, parse(itemPatch, fields));
  return {
    updated: { id: item.listId, title: item.name, meta: item.checked ? "bought" : undefined },
  };
}

async function deleteShoppingItem({ itemId }: any, { userId }: ToolContext) {
  if (typeof itemId !== "string" || !itemId) throw new HttpError(400, "itemId is required");
  const item = await prisma.shoppingItem.findFirst({ where: { id: itemId, userId }, select: { listId: true, name: true } });
  if (!item) throw notFound("Shopping item not found");
  await shopping.deleteItem(userId, itemId);
  return { deleted: { id: item.listId, title: item.name } };
}
