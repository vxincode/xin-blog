import { inArray } from "drizzle-orm";
import { db } from "@/server/db";
import { tags, type Tag } from "@/server/db/schema";
import { uniqueSlug } from "@/server/lib/slug";

/** 按名称获取标签，不存在的自动创建 */
export async function ensureTags(names: string[]): Promise<Tag[]> {
  const cleaned = Array.from(new Set(names.map((name) => name.trim()).filter(Boolean)));
  if (cleaned.length === 0) return [];

  const existing = await db.select().from(tags).where(inArray(tags.name, cleaned));
  const existingNames = new Set(existing.map((tag) => tag.name));
  const missing = cleaned.filter((name) => !existingNames.has(name));

  if (missing.length > 0) {
    const taken = new Set((await db.select({ slug: tags.slug }).from(tags)).map((row) => row.slug));
    await db
      .insert(tags)
      .values(missing.map((name) => ({ name, slug: uniqueSlug(name, taken) })))
      .onConflictDoNothing();
  }

  return db.select().from(tags).where(inArray(tags.name, cleaned));
}

export async function listTags(): Promise<Tag[]> {
  return db.select().from(tags).orderBy(tags.id);
}
