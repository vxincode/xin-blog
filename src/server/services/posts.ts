import { and, asc, count, desc, eq, ilike, inArray, ne, or, sql } from "drizzle-orm";
import { after } from "next/server";
import { generateSummary } from "@/server/ai/summary";
import { getAiSettings } from "@/server/services/ai";
import { db } from "@/server/db";
import {
  categories,
  posts,
  postTags,
  tags,
  type Category,
  type Post,
  type TocItem,
} from "@/server/db/schema";
import { renderMarkdown, stripMarkdown } from "@/server/lib/markdown";
import { ApiError } from "@/server/lib/response";
import { uniqueSlug } from "@/server/lib/slug";
import { acquireLock } from "@/server/redis";
import { ensureTags } from "./tags";

export interface PostSummary {
  id: number;
  title: string;
  slug: string;
  excerpt: string;
  cover: string;
  categoryId: number | null;
  status: "draft" | "published";
  pinned: boolean;
  views: number;
  wordCount: number;
  readingTime: number;
  aiSummary: string;
  aiSummaryModel: string;
  aiSummaryAt: Date | null;
  publishedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
  category: { id: number; name: string; slug: string } | null;
  tags: Array<{ id: number; name: string; slug: string }>;
}

export interface PostDetail extends PostSummary {
  content: string;
  contentHtml: string;
  toc: TocItem[];
}

export interface PostInput {
  title: string;
  slug?: string;
  excerpt?: string;
  content: string;
  cover?: string;
  categoryId?: number | null;
  tags?: string[];
  status?: "draft" | "published";
  pinned?: boolean;
  publishedAt?: Date | null;
}

export interface ListPostsParams {
  page?: number;
  pageSize?: number;
  categorySlug?: string;
  tagSlug?: string;
  q?: string;
  status?: "published" | "draft" | "all";
  sort?: "latest" | "oldest" | "popular";
  pinnedFirst?: boolean;
}

type CategoryLite = Pick<Category, "id" | "name" | "slug">;

function toSummary(post: Post, category: CategoryLite | null): PostSummary {
  return {
    id: post.id,
    title: post.title,
    slug: post.slug,
    excerpt: post.excerpt,
    cover: post.cover,
    categoryId: post.categoryId,
    status: post.status,
    pinned: post.pinned,
    views: post.views,
    wordCount: post.wordCount,
    readingTime: post.readingTime,
    aiSummary: post.aiSummary,
    aiSummaryModel: post.aiSummaryModel,
    aiSummaryAt: post.aiSummaryAt,
    publishedAt: post.publishedAt,
    createdAt: post.createdAt,
    updatedAt: post.updatedAt,
    category: category ? { id: category.id, name: category.name, slug: category.slug } : null,
    tags: [],
  };
}

async function attachTags(items: PostSummary[]): Promise<PostSummary[]> {
  if (items.length === 0) return items;
  const ids = items.map((item) => item.id);
  const rows = await db
    .select({ postId: postTags.postId, id: tags.id, name: tags.name, slug: tags.slug })
    .from(postTags)
    .innerJoin(tags, eq(postTags.tagId, tags.id))
    .where(inArray(postTags.postId, ids))
    .orderBy(asc(tags.id));

  const map = new Map<number, PostSummary["tags"]>();
  for (const row of rows) {
    const list = map.get(row.postId) ?? [];
    list.push({ id: row.id, name: row.name, slug: row.slug });
    map.set(row.postId, list);
  }
  return items.map((item) => ({ ...item, tags: map.get(item.id) ?? [] }));
}

const publishedAtOrCreated = sql`coalesce(${posts.publishedAt}, ${posts.createdAt})`;

export async function listPosts(params: ListPostsParams = {}) {
  const {
    page = 1,
    pageSize = 10,
    categorySlug,
    tagSlug,
    q,
    status = "published",
    sort = "latest",
    pinnedFirst = false,
  } = params;

  const conditions = [];
  if (status !== "all") conditions.push(eq(posts.status, status));
  if (categorySlug) conditions.push(eq(categories.slug, categorySlug));
  if (q) {
    const like = `%${q}%`;
    conditions.push(or(ilike(posts.title, like), ilike(posts.excerpt, like), ilike(posts.content, like))!);
  }
  if (tagSlug) {
    const rows = await db
      .select({ postId: postTags.postId })
      .from(postTags)
      .innerJoin(tags, eq(postTags.tagId, tags.id))
      .where(eq(tags.slug, tagSlug));
    const ids = rows.map((row) => row.postId);
    if (ids.length === 0) return { items: [] as PostSummary[], total: 0, page, pageSize };
    conditions.push(inArray(posts.id, ids));
  }

  const where = conditions.length > 0 ? and(...conditions) : undefined;
  const orderBy = [];
  if (pinnedFirst) orderBy.push(desc(posts.pinned));
  if (sort === "oldest") orderBy.push(asc(publishedAtOrCreated), asc(posts.id));
  else if (sort === "popular") orderBy.push(desc(posts.views), desc(posts.id));
  else orderBy.push(desc(publishedAtOrCreated), desc(posts.id));

  const [{ total }] = await db
    .select({ total: count() })
    .from(posts)
    .leftJoin(categories, eq(posts.categoryId, categories.id))
    .where(where);

  const rows = await db
    .select({ post: posts, category: categories })
    .from(posts)
    .leftJoin(categories, eq(posts.categoryId, categories.id))
    .where(where)
    .orderBy(...orderBy)
    .limit(pageSize)
    .offset((page - 1) * pageSize);

  const items = await attachTags(rows.map((row) => toSummary(row.post, row.category)));
  return { items, total, page, pageSize };
}

export async function getPostBySlug(
  slug: string,
  options: { includeDraft?: boolean } = {},
): Promise<PostDetail | null> {
  const conditions = [eq(posts.slug, slug)];
  if (!options.includeDraft) conditions.push(eq(posts.status, "published"));

  const [row] = await db
    .select({ post: posts, category: categories })
    .from(posts)
    .leftJoin(categories, eq(posts.categoryId, categories.id))
    .where(and(...conditions))
    .limit(1);
  if (!row) return null;

  const [summary] = await attachTags([toSummary(row.post, row.category)]);
  return {
    ...summary!,
    content: row.post.content,
    contentHtml: row.post.contentHtml,
    toc: row.post.toc ?? [],
  };
}

export async function getPostById(id: number): Promise<PostDetail> {
  const [row] = await db
    .select({ post: posts, category: categories })
    .from(posts)
    .leftJoin(categories, eq(posts.categoryId, categories.id))
    .where(eq(posts.id, id))
    .limit(1);
  if (!row) throw new ApiError("文章不存在", 404);

  const [summary] = await attachTags([toSummary(row.post, row.category)]);
  return {
    ...summary!,
    content: row.post.content,
    contentHtml: row.post.contentHtml,
    toc: row.post.toc ?? [],
  };
}

/** 上一篇（更早）与下一篇（更新）的已发布文章 */
export async function getAdjacentPosts(post: { id: number; publishedAt: Date | null }) {
  if (!post.publishedAt) return { prev: null, next: null };

  const select = db
    .select({ post: posts, category: categories })
    .from(posts)
    .leftJoin(categories, eq(posts.categoryId, categories.id));

  const [prev] = await select
    .where(
      and(
        eq(posts.status, "published"),
        sql`(${posts.publishedAt}, ${posts.id}) < (${post.publishedAt}, ${post.id})`,
      ),
    )
    .orderBy(desc(posts.publishedAt), desc(posts.id))
    .limit(1);

  const [next] = await select
    .where(
      and(
        eq(posts.status, "published"),
        sql`(${posts.publishedAt}, ${posts.id}) > (${post.publishedAt}, ${post.id})`,
      ),
    )
    .orderBy(asc(posts.publishedAt), asc(posts.id))
    .limit(1);

  return {
    prev: prev ? toSummary(prev.post, prev.category) : null,
    next: next ? toSummary(next.post, next.category) : null,
  };
}

export async function getRelatedPosts(
  post: { id: number; categoryId: number | null },
  limit = 3,
): Promise<PostSummary[]> {
  const conditions = [eq(posts.status, "published"), ne(posts.id, post.id)];
  if (post.categoryId) conditions.push(eq(posts.categoryId, post.categoryId));

  const rows = await db
    .select({ post: posts, category: categories })
    .from(posts)
    .leftJoin(categories, eq(posts.categoryId, categories.id))
    .where(and(...conditions))
    .orderBy(desc(posts.publishedAt), desc(posts.id))
    .limit(limit);

  return attachTags(rows.map((row) => toSummary(row.post, row.category)));
}

async function takenSlugs(excludeId?: number): Promise<Set<string>> {
  const rows = await db.select({ id: posts.id, slug: posts.slug }).from(posts);
  const taken = new Set<string>();
  for (const row of rows) {
    if (row.id !== excludeId) taken.add(row.slug);
  }
  return taken;
}

async function syncTags(postId: number, names: string[]): Promise<void> {
  const cleaned = Array.from(new Set(names.map((name) => name.trim()).filter(Boolean))).slice(0, 10);
  await db.delete(postTags).where(eq(postTags.postId, postId));
  if (cleaned.length === 0) return;
  const tagRows = await ensureTags(cleaned);
  await db
    .insert(postTags)
    .values(tagRows.map((tag) => ({ postId, tagId: tag.id })))
    .onConflictDoNothing();
}

/** 发布后异步生成 AI 摘要，不阻塞响应。开关与「自动生成」都在设置里，这里异步判断 */
function scheduleSummary(postId: number): void {
  // 脚本等非请求上下文由调用方显式生成（例如种子脚本）
  if (!process.env.NEXT_RUNTIME) return;
  const run = async () => {
    const settings = await getAiSettings();
    if (!settings.enabled || !settings.autoSummary) return;
    await generateAndSaveSummary(postId);
  };
  try {
    after(() => run());
  } catch {
    void run();
  }
}

export async function createPost(input: PostInput): Promise<PostDetail> {
  const rendered = await renderMarkdown(input.content);
  const slug = uniqueSlug(input.slug?.trim() || input.title, await takenSlugs());
  const status = input.status ?? "draft";
  const publishedAt =
    status === "published" ? (input.publishedAt ?? new Date()) : (input.publishedAt ?? null);

  const [row] = await db
    .insert(posts)
    .values({
      title: input.title.trim(),
      slug,
      excerpt: input.excerpt?.trim() || rendered.excerpt,
      content: input.content,
      contentHtml: rendered.html,
      toc: rendered.toc,
      cover: input.cover?.trim() ?? "",
      categoryId: input.categoryId ?? null,
      status,
      pinned: input.pinned ?? false,
      wordCount: rendered.wordCount,
      readingTime: rendered.readingTime,
      publishedAt,
    })
    .returning({ id: posts.id });

  const id = row!.id;
  await syncTags(id, input.tags ?? []);
  const post = await getPostById(id);
  if (status === "published") scheduleSummary(id);
  return post;
}

export async function updatePost(id: number, input: Partial<PostInput>): Promise<PostDetail> {
  const existing = await db.query.posts.findFirst({ where: eq(posts.id, id) });
  if (!existing) throw new ApiError("文章不存在", 404);

  const patch: Partial<typeof posts.$inferInsert> = { updatedAt: new Date() };
  let contentChanged = false;
  let autoExcerpt = "";

  if (input.title !== undefined) patch.title = input.title.trim();

  if (input.content !== undefined && input.content !== existing.content) {
    const rendered = await renderMarkdown(input.content);
    patch.content = input.content;
    patch.contentHtml = rendered.html;
    patch.toc = rendered.toc;
    patch.wordCount = rendered.wordCount;
    patch.readingTime = rendered.readingTime;
    autoExcerpt = rendered.excerpt;
    contentChanged = true;
  }

  if (input.excerpt !== undefined) {
    patch.excerpt = input.excerpt.trim() || autoExcerpt || existing.excerpt;
  } else if (contentChanged && existing.excerpt === stripMarkdown(existing.content).slice(0, 160)) {
    // 摘要一直是自动生成的，跟随正文更新
    patch.excerpt = autoExcerpt;
  }

  if (input.slug !== undefined && input.slug.trim() && input.slug.trim() !== existing.slug) {
    patch.slug = uniqueSlug(input.slug.trim(), await takenSlugs(id));
  }
  if (input.cover !== undefined) patch.cover = input.cover.trim();
  if (input.categoryId !== undefined) patch.categoryId = input.categoryId;
  if (input.pinned !== undefined) patch.pinned = input.pinned;
  if (input.status !== undefined) {
    patch.status = input.status;
    if (input.status === "published" && !existing.publishedAt) {
      patch.publishedAt = input.publishedAt ?? new Date();
    }
  }
  if (input.publishedAt !== undefined) patch.publishedAt = input.publishedAt;

  await db.update(posts).set(patch).where(eq(posts.id, id));
  if (input.tags !== undefined) await syncTags(id, input.tags);

  const post = await getPostById(id);
  if (post.status === "published" && (contentChanged || !post.aiSummary)) {
    scheduleSummary(id);
  }
  return post;
}

export async function deletePost(id: number): Promise<void> {
  const deleted = await db.delete(posts).where(eq(posts.id, id)).returning({ id: posts.id });
  if (deleted.length === 0) throw new ApiError("文章不存在", 404);
}

export async function incrementViews(id: number): Promise<number> {
  const [row] = await db
    .update(posts)
    .set({ views: sql`${posts.views} + 1` })
    .where(eq(posts.id, id))
    .returning({ views: posts.views });
  return row?.views ?? 0;
}

/** 生成并保存 AI 摘要。自动任务用锁避免并发重复，手动重新生成则强制执行。 */
export async function generateAndSaveSummary(
  id: number,
  options: { force?: boolean } = {},
): Promise<PostDetail> {
  const settings = await getAiSettings();
  if (!settings.enabled) {
    // 手动生成时给出明确提示；自动任务直接跳过
    if (options.force) throw new ApiError("AI 摘要已关闭，请先在「设置 → AI 摘要」里开启", 400);
    return getPostById(id);
  }

  const post = await getPostById(id);
  if (!options.force) {
    if (post.aiSummary) return post;
    const acquired = await acquireLock(`ai:summary:${id}`, 60);
    if (!acquired) return post;
  }

  const result = await generateSummary({ title: post.title, content: post.content }, settings);
  await db
    .update(posts)
    .set({
      aiSummary: result.summary,
      aiSummaryModel: result.model,
      aiSummaryAt: new Date(),
      updatedAt: new Date(),
    })
    .where(eq(posts.id, id));

  return getPostById(id);
}
