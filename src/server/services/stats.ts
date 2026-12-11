import { count, desc, eq, sql } from "drizzle-orm";
import { db } from "@/server/db";
import { links, messages, moments, posts } from "@/server/db/schema";

export async function getDashboardStats() {
  const [
    [postTotal],
    [postPublished],
    [postDraft],
    [momentTotal],
    [messageTotal],
    [messagePending],
    [linkTotal],
    [linkPending],
    [views],
  ] = await Promise.all([
    db.select({ value: count() }).from(posts),
    db.select({ value: count() }).from(posts).where(eq(posts.status, "published")),
    db.select({ value: count() }).from(posts).where(eq(posts.status, "draft")),
    db.select({ value: count() }).from(moments),
    db.select({ value: count() }).from(messages),
    db.select({ value: count() }).from(messages).where(eq(messages.status, "pending")),
    db.select({ value: count() }).from(links),
    db.select({ value: count() }).from(links).where(eq(links.status, "pending")),
    db.select({ value: sql<number>`coalesce(sum(${posts.views}), 0)::int` }).from(posts),
  ]);

  const recentPosts = await db
    .select({
      id: posts.id,
      title: posts.title,
      slug: posts.slug,
      status: posts.status,
      views: posts.views,
      publishedAt: posts.publishedAt,
      updatedAt: posts.updatedAt,
    })
    .from(posts)
    .orderBy(desc(posts.updatedAt), desc(posts.id))
    .limit(5);

  const recentMessages = await db
    .select({
      id: messages.id,
      nickname: messages.nickname,
      content: messages.content,
      status: messages.status,
      postId: messages.postId,
      createdAt: messages.createdAt,
    })
    .from(messages)
    .orderBy(desc(messages.createdAt), desc(messages.id))
    .limit(5);

  return {
    posts: { total: postTotal!.value, published: postPublished!.value, draft: postDraft!.value },
    moments: { total: momentTotal!.value },
    messages: { total: messageTotal!.value, pending: messagePending!.value },
    links: { total: linkTotal!.value, pending: linkPending!.value },
    views: views!.value,
    recentPosts,
    recentMessages,
  };
}

/** 最近一次内容更新时间，用于页脚 */
export async function getLastUpdated(): Promise<Date | null> {
  const [row] = await db
    .select({ value: sql<Date | null>`max(${posts.updatedAt})` })
    .from(posts);
  return row?.value ?? null;
}
