import type { Request, Response } from "express";
import { z } from "zod";
import * as shoppingService from "@/modules/shopping/shopping.service";
import { MAX_ITEMS_PER_LIST } from "@/modules/shopping/shopping.service";
import { COLORS, id, optionalText, parse, requiredText } from "@/utils/validate";

type IdParams = { id: string };

const listBody = z.object({
  name: requiredText(60),
  color: z.enum(COLORS, { error: "must be a known color" }).optional(),
});

const nullableNumber = (max: number) =>
  z.number({ error: "must be a number" }).min(0, "must be 0 or more").max(max, `must be ${max} or less`).nullish();

/** Fields of one item; shared with the assistant tools. */
export const itemFields = z.object({
  name: requiredText(120),
  quantity: nullableNumber(100000),
  unit: optionalText(20),
  category: optionalText(40),
  price: nullableNumber(1_000_000_000_000),
  note: optionalText(500),
});

const addItemsBody = z.union([
  z.object({ items: z.array(itemFields).min(1, "needs at least one item").max(MAX_ITEMS_PER_LIST) }),
  itemFields,
]);

export const itemPatch = itemFields.partial().extend({ checked: z.boolean({ error: "must be true or false" }).optional() });

const reorderBody = z.object({ ids: z.array(id).max(MAX_ITEMS_PER_LIST) });

// GET /api/shopping/lists
export async function listLists(req: Request, res: Response) {
  res.json(await shoppingService.listLists(req.userId!));
}

// POST /api/shopping/lists
export async function createList(req: Request, res: Response) {
  res.status(201).json(await shoppingService.createList(req.userId!, parse(listBody, req.body)));
}

// PATCH /api/shopping/lists/reorder — { ids }
export async function reorderLists(req: Request, res: Response) {
  await shoppingService.reorderLists(req.userId!, parse(reorderBody, req.body).ids);
  res.status(204).send();
}

// GET /api/shopping/lists/:id
export async function getList(req: Request<IdParams>, res: Response) {
  res.json(await shoppingService.getList(req.userId!, req.params.id));
}

// PATCH /api/shopping/lists/:id
export async function updateList(req: Request<IdParams>, res: Response) {
  res.json(await shoppingService.updateList(req.userId!, req.params.id, parse(listBody.partial(), req.body)));
}

// DELETE /api/shopping/lists/:id
export async function deleteList(req: Request<IdParams>, res: Response) {
  await shoppingService.deleteList(req.userId!, req.params.id);
  res.status(204).send();
}

// POST /api/shopping/lists/:id/items — one item, or { items: [...] }
export async function addItems(req: Request<IdParams>, res: Response) {
  const body = parse(addItemsBody, req.body);
  const items = "items" in body ? body.items : [body];
  res.status(201).json(await shoppingService.addItems(req.userId!, req.params.id, items));
}

// PATCH /api/shopping/lists/:id/items/reorder — { ids } (open items, top to bottom)
export async function reorderItems(req: Request<IdParams>, res: Response) {
  await shoppingService.reorderItems(req.userId!, req.params.id, parse(reorderBody, req.body).ids);
  res.status(204).send();
}

// DELETE /api/shopping/lists/:id/items/checked
export async function clearChecked(req: Request<IdParams>, res: Response) {
  res.json(await shoppingService.clearChecked(req.userId!, req.params.id));
}

// POST /api/shopping/lists/:id/uncheck-all
export async function uncheckAll(req: Request<IdParams>, res: Response) {
  res.json(await shoppingService.uncheckAll(req.userId!, req.params.id));
}

// PATCH /api/shopping/items/:id
export async function updateItem(req: Request<IdParams>, res: Response) {
  res.json(await shoppingService.updateItem(req.userId!, req.params.id, parse(itemPatch, req.body)));
}

// DELETE /api/shopping/items/:id
export async function deleteItem(req: Request<IdParams>, res: Response) {
  await shoppingService.deleteItem(req.userId!, req.params.id);
  res.status(204).send();
}

// GET /api/shopping/suggestions
export async function suggestions(req: Request, res: Response) {
  res.json(await shoppingService.suggestions(req.userId!));
}
