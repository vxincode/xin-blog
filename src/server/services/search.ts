import { and, desc, eq, ilike, or } from "drizzle-orm";
import { db } from "@/server/db";
import { categories, links, moments, posts } from "@/server/db/schema";

export interface SearchResults {
  posts: Array<{
    title: string;
    slug: string;
    excerpt: string;
    categoryName: string | null;
    publishedAt: Date | null;
  }>;
  moments: Array<{ id: number; content: string; createdAt: Date }>;
  links: Array<{ name: string; url: string; description: string }>;
  categories: Array<{ name: string; slug: string }>;
}

export async function searchAll(query: string, limit = 8): Promise<SearchResults> {
  const q = query.trim();
  if (!q) return { posts: [], moments: [], links: [], categories: [] };
  const like = `%${q}%`;

  const [postRows, momentRows, linkRows, categoryRows] = await Promise.all([
    db
      .select({
        title: posts.title,
        slug: posts.slug,
        excerpt: posts.excerpt,
        categoryName: categories.name,
        publishedAt: posts.publishedAt,
      })
      .from(posts)
      .leftJoin(categories, eq(posts.categoryId, categories.id))
      .where(
        and(
          eq(posts.status, "published"),
          or(ilike(posts.title, like), ilike(posts.excerpt, like), ilike(posts.content, like)),
        ),
      )
      .orderBy(desc(posts.publishedAt), desc(posts.id))
      .limit(limit),
    db
      .select({ id: moments.id, content: moments.content, createdAt: moments.createdAt })
      .from(moments)
      .where(ilike(moments.content, like))
      .orderBy(desc(moments.createdAt), desc(moments.id))
      .limit(5),
    db
      .select({ name: links.name, url: links.url, description: links.description })
      .from(links)
      .where(
        and(
          eq(links.status, "approved"),
          or(ilike(links.name, like), ilike(links.description, like)),
        ),
      )
      .orderBy(links.sortOrder)
      .limit(5),
    db
      .select({ name: categories.name, slug: categories.slug })
      .from(categories)
      .where(ilike(categories.name, like))
      .orderBy(categories.sortOrder)
      .limit(5),
  ]);

  return { posts: postRows, moments: momentRows, links: linkRows, categories: categoryRows };
}
