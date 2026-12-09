import { prisma } from "@/lib/prisma";
import { HttpError, notFound } from "@/utils/http-error";

export const MAX_LISTS = 50;
export const MAX_ITEMS_PER_LIST = 500;

export interface ListInput {
  name: string;
  color?: string;
}

export interface ItemInput {
  name: string;
  quantity?: number | null;
  unit?: string | null;
  category?: string | null;
  price?: number | null;
  note?: string | null;
}

export type ItemPatch = Partial<ItemInput> & { checked?: boolean };

const itemSelect = {
  id: true,
  listId: true,
  name: true,
  quantity: true,
  unit: true,
  category: true,
  price: true,
  note: true,
  checked: true,
  checkedAt: true,
  position: true,
  createdAt: true,
} as const;

// open items in their order, then what's already in the cart (latest first)
const itemOrder = [{ checked: "asc" }, { position: "asc" }, { createdAt: "asc" }] as const;

/** Counts and the estimated total, computed from a list's items. */
function summarize(items: { checked: boolean; price: number | null }[]) {
  const open = items.filter((i) => !i.checked);
  const sum = (xs: typeof items) => xs.reduce((n, i) => n + (i.price ?? 0), 0);
  return {
    itemCount: items.length,
    checkedCount: items.length - open.length,
    total: sum(items),
    remainingTotal: sum(open),
  };
}

// ── Lists ────────────────────────────────────────────────────────────────

export async function listLists(userId: string) {
  const lists = await prisma.shoppingList.findMany({
    where: { userId },
    orderBy: [{ position: "asc" }, { createdAt: "asc" }],
    include: {
      items: { select: { name: true, checked: true, price: true }, orderBy: [...itemOrder] },
    },
  });
  return lists.map(({ items, ...list }) => ({
    ...list,
    ...summarize(items),
    // a peek at what's still needed, for the list card
    preview: items.filter((i) => !i.checked).slice(0, 4).map((i) => i.name),
  }));
}

async function assertListOwner(userId: string, id: string) {
  const list = await prisma.shoppingList.findFirst({ where: { id, userId }, select: { id: true } });
  if (!list) throw notFound("Shopping list not found");
}

export async function getList(userId: string, id: string) {
  const list = await prisma.shoppingList.findFirst({
    where: { id, userId },
    include: { items: { select: itemSelect, orderBy: [...itemOrder] } },
  });
  if (!list) throw notFound("Shopping list not found");
  return { ...list, ...summarize(list.items) };
}

export async function createList(userId: string, input: ListInput) {
  if ((await prisma.shoppingList.count({ where: { userId } })) >= MAX_LISTS) {
    throw new HttpError(400, `You can have up to ${MAX_LISTS} shopping lists`);
  }
  const last = await prisma.shoppingList.findFirst({
    where: { userId },
    orderBy: { position: "desc" },
    select: { position: true },
  });
  return prisma.shoppingList.create({
    data: { userId, name: input.name, color: input.color ?? "green", position: (last?.position ?? 0) + 1 },
  });
}

export async function updateList(userId: string, id: string, input: Partial<ListInput>) {
  await assertListOwner(userId, id);
  return prisma.shoppingList.update({ where: { id }, data: input });
}

export async function deleteList(userId: string, id: string) {
  const { count } = await prisma.shoppingList.deleteMany({ where: { id, userId } });
  if (!count) throw notFound("Shopping list not found");
}

/** Lists in the order given (ids the user owns; others are ignored). */
export async function reorderLists(userId: string, ids: string[]) {
  const owned = await prisma.shoppingList.findMany({ where: { userId, id: { in: ids } }, select: { id: true } });
  const ownedIds = new Set(owned.map((l) => l.id));
  await prisma.$transaction(
    ids.filter((id) => ownedIds.has(id)).map((id, i) =>
      prisma.shoppingList.update({ where: { id }, data: { position: i + 1 } })),
  );
}

// ── Items ────────────────────────────────────────────────────────────────

/**
 * Adds items to the end of a list. An open item with the same name (any case) is
 * not duplicated: its quantity grows instead when both have one.
 */
export async function addItems(userId: string, listId: string, inputs: ItemInput[]) {
  await assertListOwner(userId, listId);
  const existing = await prisma.shoppingItem.findMany({
    where: { listId },
    select: { id: true, name: true, checked: true, quantity: true, unit: true, position: true },
  });
  if (existing.length + inputs.length > MAX_ITEMS_PER_LIST) {
    throw new HttpError(400, `A list can hold up to ${MAX_ITEMS_PER_LIST} items`);
  }
  let position = existing.reduce((max, i) => Math.max(max, i.position), 0);
  const key = (name: string) => name.trim().toLocaleLowerCase();
  const openByName = new Map(existing.filter((i) => !i.checked).map((i) => [key(i.name), i]));

  return prisma.$transaction(async (tx) => {
    const results = [];
    for (const input of inputs) {
      const same = openByName.get(key(input.name));
      if (same) {
        const merge = same.quantity != null && input.quantity != null && (same.unit ?? null) === (input.unit ?? null);
        const updated = await tx.shoppingItem.update({
          where: { id: same.id },
          data: {
            ...(merge ? { quantity: same.quantity! + input.quantity! } : {}),
            ...(input.category !== undefined && input.category !== null ? { category: input.category } : {}),
            ...(input.price !== undefined && input.price !== null ? { price: input.price } : {}),
            ...(input.note ? { note: input.note } : {}),
          },
          select: itemSelect,
        });
        same.quantity = updated.quantity;
        results.push(updated);
        continue;
      }
      // a crossed-off item with the same name comes back instead of a duplicate
      const crossed = existing.find((i) => i.checked && key(i.name) === key(input.name));
      const data = {
        name: input.name,
        quantity: input.quantity ?? null,
        unit: input.unit ?? null,
        category: input.category ?? null,
        price: input.price ?? null,
        note: input.note ?? null,
        checked: false,
        checkedAt: null,
        position: ++position,
      };
      const item = crossed
        ? await tx.shoppingItem.update({ where: { id: crossed.id }, data, select: itemSelect })
        : await tx.shoppingItem.create({ data: { ...data, userId, listId }, select: itemSelect });
      if (crossed) crossed.checked = false;
      openByName.set(key(item.name), {
        id: item.id, name: item.name, checked: false, quantity: item.quantity, unit: item.unit, position: item.position,
      });
      results.push(item);
    }
    await tx.shoppingList.update({ where: { id: listId }, data: { updatedAt: new Date() } });
    return results;
  });
}

async function assertItemOwner(userId: string, id: string) {
  const item = await prisma.shoppingItem.findFirst({ where: { id, userId }, select: { id: true, listId: true } });
  if (!item) throw notFound("Shopping item not found");
  return item;
}

export async function updateItem(userId: string, id: string, patch: ItemPatch) {
  await assertItemOwner(userId, id);
  const { checked, ...fields } = patch;
  return prisma.shoppingItem.update({
    where: { id },
    data: {
      ...fields,
      ...(checked !== undefined ? { checked, checkedAt: checked ? new Date() : null } : {}),
    },
    select: itemSelect,
  });
}

export async function deleteItem(userId: string, id: string) {
  const { count } = await prisma.shoppingItem.deleteMany({ where: { id, userId } });
  if (!count) throw notFound("Shopping item not found");
}

/** Open items in the order given; ids outside the list are ignored. */
export async function reorderItems(userId: string, listId: string, ids: string[]) {
  await assertListOwner(userId, listId);
  const owned = await prisma.shoppingItem.findMany({ where: { listId, id: { in: ids } }, select: { id: true } });
  const ownedIds = new Set(owned.map((i) => i.id));
  await prisma.$transaction(
    ids.filter((id) => ownedIds.has(id)).map((id, i) =>
      prisma.shoppingItem.update({ where: { id }, data: { position: i + 1 } })),
  );
}

/** Removes everything already bought. */
export async function clearChecked(userId: string, listId: string) {
  await assertListOwner(userId, listId);
  const { count } = await prisma.shoppingItem.deleteMany({ where: { listId, userId, checked: true } });
  return { deleted: count };
}

/** "Shop again": every item goes back on the list (a weekly groceries list). */
export async function uncheckAll(userId: string, listId: string) {
  await assertListOwner(userId, listId);
  const { count } = await prisma.shoppingItem.updateMany({
    where: { listId, userId, checked: true },
    data: { checked: false, checkedAt: null },
  });
  return { updated: count };
}

/**
 * Names the user has added before, most used first, with the unit / category they
 * last had: quick-add autocomplete and "buy again" chips.
 */
export async function suggestions(userId: string, limit = 40) {
  const rows = await prisma.shoppingItem.findMany({
    where: { userId },
    select: { name: true, unit: true, category: true, updatedAt: true },
    orderBy: { updatedAt: "desc" },
    take: 1000,
  });
  const byName = new Map<string, { name: string; unit: string | null; category: string | null; count: number }>();
  for (const row of rows) {
    const k = row.name.trim().toLocaleLowerCase();
    const hit = byName.get(k);
    if (hit) hit.count += 1;
    else byName.set(k, { name: row.name, unit: row.unit, category: row.category, count: 1 });
  }
  return [...byName.values()].sort((a, b) => b.count - a.count).slice(0, limit);
}
