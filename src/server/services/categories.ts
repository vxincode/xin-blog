import { and, asc, count, eq } from "drizzle-orm";
import { db } from "@/server/db";
import { categories, posts, type Category } from "@/server/db/schema";
import { ApiError } from "@/server/lib/response";
import { uniqueSlug } from "@/server/lib/slug";
import { cacheDel, cacheGet, cacheSet } from "@/server/redis";

export interface CategoryWithCount extends Category {
  postCount: number;
}

export interface CategoryInput {
  name: string;
  slug?: string;
  description?: string;
  sortOrder?: number;
}

const CACHE_KEY = "cache:categories:published";

async function takenSlugs(excludeId?: number): Promise<Set<string>> {
  const rows = await db.select({ id: categories.id, slug: categories.slug }).from(categories);
  const taken = new Set<string>();
  for (const row of rows) {
    if (row.id !== excludeId) taken.add(row.slug);
  }
  return taken;
}

export async function listCategories(
  options: { publishedOnly?: boolean } = {},
): Promise<CategoryWithCount[]> {
  if (options.publishedOnly) {
    const cached = await cacheGet<CategoryWithCount[]>(CACHE_KEY);
    if (cached) return cached;
  }

  const rows = await db
    .select({ category: categories, postCount: count(posts.id) })
    .from(categories)
    .leftJoin(
      posts,
      options.publishedOnly
        ? and(eq(posts.categoryId, categories.id), eq(posts.status, "published"))
        : eq(posts.categoryId, categories.id),
    )
    .groupBy(categories.id)
    .orderBy(asc(categories.sortOrder), asc(categories.id));

  const result = rows.map((row) => ({ ...row.category, postCount: row.postCount }));
  if (options.publishedOnly) await cacheSet(CACHE_KEY, result, 3600);
  return result;
}

export async function getCategoryBySlug(slug: string): Promise<Category | null> {
  const [row] = await db.select().from(categories).where(eq(categories.slug, slug)).limit(1);
  return row ?? null;
}

export async function createCategory(input: CategoryInput): Promise<Category> {
  const name = input.name.trim();
  if (!name) throw new ApiError("分类名称不能为空", 400);

  const [duplicate] = await db.select({ id: categories.id }).from(categories).where(eq(categories.name, name)).limit(1);
  if (duplicate) throw new ApiError("分类名称已存在", 409);

  const [row] = await db
    .insert(categories)
    .values({
      name,
      slug: uniqueSlug(input.slug?.trim() || name, await takenSlugs()),
      description: input.description?.trim() ?? "",
      sortOrder: input.sortOrder ?? 0,
    })
    .returning();

  await cacheDel(CACHE_KEY);
  return row!;
}

export async function updateCategory(id: number, input: Partial<CategoryInput>): Promise<Category> {
  const existing = await db.query.categories.findFirst({ where: eq(categories.id, id) });
  if (!existing) throw new ApiError("分类不存在", 404);

  const patch: Partial<typeof categories.$inferInsert> = {};
  if (input.name !== undefined) {
    const name = input.name.trim();
    if (!name) throw new ApiError("分类名称不能为空", 400);
    if (name !== existing.name) {
      const [duplicate] = await db.select({ id: categories.id }).from(categories).where(eq(categories.name, name)).limit(1);
      if (duplicate) throw new ApiError("分类名称已存在", 409);
    }
    patch.name = name;
  }
  if (input.slug !== undefined && input.slug.trim() && input.slug.trim() !== existing.slug) {
    patch.slug = uniqueSlug(input.slug.trim(), await takenSlugs(id));
  }
  if (input.description !== undefined) patch.description = input.description.trim();
  if (input.sortOrder !== undefined) patch.sortOrder = input.sortOrder;

  const [row] = await db.update(categories).set(patch).where(eq(categories.id, id)).returning();
  await cacheDel(CACHE_KEY);
  return row!;
}

export async function deleteCategory(id: number): Promise<void> {
  const deleted = await db.delete(categories).where(eq(categories.id, id)).returning({ id: categories.id });
  if (deleted.length === 0) throw new ApiError("分类不存在", 404);
  await cacheDel(CACHE_KEY);
}
