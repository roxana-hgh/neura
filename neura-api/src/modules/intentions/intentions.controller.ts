import type { Request, Response } from "express";
import { z } from "zod";
import * as intentionsService from "@/modules/intentions/intentions.service";
import { parse, requiredText } from "@/utils/validate";

type IdParams = { id: string };

const titleBody = z.object({ title: requiredText(intentionsService.MAX_TITLE) });

// GET /api/intentions
export async function listIntentions(req: Request, res: Response) {
  res.json(await intentionsService.listIntentions(req.userId!));
}

// POST /api/intentions
export async function createIntention(req: Request, res: Response) {
  const item = await intentionsService.createIntention(req.userId!, parse(titleBody, req.body).title);
  res.status(201).json(item);
}

// PATCH /api/intentions/:id
export async function updateIntention(req: Request<IdParams>, res: Response) {
  res.json(await intentionsService.updateIntention(req.userId!, req.params.id, parse(titleBody, req.body).title));
}

// DELETE /api/intentions/:id
export async function deleteIntention(req: Request<IdParams>, res: Response) {
  await intentionsService.deleteIntention(req.userId!, req.params.id);
  res.status(204).send();
}
