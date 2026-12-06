import { prisma } from "@/lib/prisma";
import { HttpError, notFound } from "@/utils/http-error";

export const MAX_TITLE = 80;
// a handful keeps it a focus list, not a second task list
export const MAX_INTENTIONS = 8;

const select = { id: true, title: true, createdAt: true } as const;

export function listIntentions(userId: string) {
  return prisma.intention.findMany({ where: { userId }, select, orderBy: { createdAt: "asc" } });
}

export async function createIntention(userId: string, title: string) {
  if ((await prisma.intention.count({ where: { userId } })) >= MAX_INTENTIONS) {
    throw new HttpError(400, `You can keep up to ${MAX_INTENTIONS} focuses`);
  }
  return prisma.intention.create({ data: { userId, title }, select });
}

async function assertOwner(userId: string, id: string) {
  const item = await prisma.intention.findFirst({ where: { id, userId }, select: { id: true } });
  if (!item) throw notFound("Intention not found");
}

export async function updateIntention(userId: string, id: string, title: string) {
  await assertOwner(userId, id);
  return prisma.intention.update({ where: { id }, data: { title }, select });
}

export async function deleteIntention(userId: string, id: string) {
  await assertOwner(userId, id);
  await prisma.intention.delete({ where: { id } });
}
