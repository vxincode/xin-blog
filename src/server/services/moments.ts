import { count, desc, eq } from "drizzle-orm";
import { db } from "@/server/db";
import { moments, type Moment } from "@/server/db/schema";
import { ApiError } from "@/server/lib/response";

export interface MomentInput {
  content: string;
  images?: string[];
  location?: string;
  mood?: string;
  pinned?: boolean;
  createdAt?: Date;
}

export async function listMoments(params: { page?: number; pageSize?: number } = {}) {
  const { page = 1, pageSize = 10 } = params;
  const [{ total }] = await db.select({ total: count() }).from(moments);
  const items = await db
    .select()
    .from(moments)
    .orderBy(desc(moments.pinned), desc(moments.createdAt), desc(moments.id))
    .limit(pageSize)
    .offset((page - 1) * pageSize);
  return { items, total, page, pageSize };
}

export async function getMoment(id: number): Promise<Moment> {
  const [row] = await db.select().from(moments).where(eq(moments.id, id)).limit(1);
  if (!row) throw new ApiError("说说不存在", 404);
  return row;
}

export async function createMoment(input: MomentInput): Promise<Moment> {
  const content = input.content.trim();
  if (!content) throw new ApiError("内容不能为空", 400);

  const [row] = await db
    .insert(moments)
    .values({
      content,
      images: (input.images ?? []).filter(Boolean).slice(0, 9),
      location: input.location?.trim() ?? "",
      mood: input.mood?.trim() ?? "",
      pinned: input.pinned ?? false,
      ...(input.createdAt ? { createdAt: input.createdAt } : {}),
    })
    .returning();
  return row!;
}

export async function updateMoment(id: number, input: Partial<MomentInput>): Promise<Moment> {
  const patch: Partial<typeof moments.$inferInsert> = { updatedAt: new Date() };
  if (input.content !== undefined) {
    const content = input.content.trim();
    if (!content) throw new ApiError("内容不能为空", 400);
    patch.content = content;
  }
  if (input.images !== undefined) patch.images = input.images.filter(Boolean).slice(0, 9);
  if (input.location !== undefined) patch.location = input.location.trim();
  if (input.mood !== undefined) patch.mood = input.mood.trim();
  if (input.pinned !== undefined) patch.pinned = input.pinned;
  if (input.createdAt !== undefined) patch.createdAt = input.createdAt;

  const [row] = await db.update(moments).set(patch).where(eq(moments.id, id)).returning();
  if (!row) throw new ApiError("说说不存在", 404);
  return row;
}

export async function deleteMoment(id: number): Promise<void> {
  const deleted = await db.delete(moments).where(eq(moments.id, id)).returning({ id: moments.id });
  if (deleted.length === 0) throw new ApiError("说说不存在", 404);
}
