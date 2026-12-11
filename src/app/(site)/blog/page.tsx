import { Search } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Pagination } from "@/components/site/pagination";
import { PostGrid } from "@/components/site/post-grid";
import { PageHeading } from "@/components/site/section";
import { Input } from "@/components/ui/input";
import { PAGE_SIZE } from "@/config/site";
import { cn } from "@/lib/utils";
import { listCategories } from "@/server/services/categories";
import { listPosts } from "@/server/services/posts";
import { getProfile } from "@/server/services/settings";

export const metadata: Metadata = {
  title: "文章",
  description: "全部文章。",
};

interface BlogSearchParams {
  page?: string;
  q?: string;
  category?: string;
  tag?: string;
}

export default async function BlogPage({
  searchParams,
}: {
  searchParams: Promise<BlogSearchParams>;
}) {
  const params = await searchParams;
  const page = Math.max(1, Number(params.page) || 1);
  const q = params.q?.trim() ?? "";
  const categorySlug = params.category ?? "";
  const tagSlug = params.tag ?? "";

  const [{ items, total, pageSize }, categories, profile] = await Promise.all([
    listPosts({
      page,
      pageSize: PAGE_SIZE,
      q: q || undefined,
      categorySlug: categorySlug || undefined,
      tagSlug: tagSlug || undefined,
      pinnedFirst: true,
    }),
    listCategories({ publishedOnly: true }),
    getProfile(),
  ]);

  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const withQuery = (category: string) => {
    const search = new URLSearchParams();
    if (category) search.set("category", category);
    if (tagSlug) search.set("tag", tagSlug);
    if (q) search.set("q", q);
    const query = search.toString();
    return query ? `/blog?${query}` : "/blog";
  };
  const filtered = Boolean(q || categorySlug || tagSlug);

  return (
    <div className="mx-auto md:max-w-3xl">
      <PageHeading label="文章" title={profile.blogHeading} />

      <section className="screen-line-bottom border-x px-4 py-4">
        <form action="/blog" method="get" className="relative">
          {categorySlug ? <input type="hidden" name="category" value={categorySlug} /> : null}
          {tagSlug ? <input type="hidden" name="tag" value={tagSlug} /> : null}
          <Search
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <Input
            name="q"
            defaultValue={q}
            placeholder="搜索文章…"
            aria-label="搜索文章"
            className="pl-9"
          />
        </form>

        <div className="mt-3 flex flex-wrap gap-1.5">
          <Link
            href={withQuery("")}
            className={cn(
              "tag-chip transition-colors hover:text-foreground",
              !categorySlug && "border-foreground text-foreground",
            )}
          >
            全部
          </Link>
          {categories.map((category) => (
            <Link
              key={category.id}
              href={withQuery(category.slug)}
              className={cn(
                "tag-chip transition-colors hover:text-foreground",
                categorySlug === category.slug && "border-foreground text-foreground",
              )}
            >
              {category.name} ({category.postCount})
            </Link>
          ))}
          {tagSlug ? (
            <Link href={withQuery(categorySlug)} className="tag-chip border-foreground text-foreground">
              标签：{tagSlug} ×
            </Link>
          ) : null}
        </div>
      </section>

      <section className="screen-line-bottom border-x">
        <PostGrid posts={items} emptyText={filtered ? "没有找到符合条件的文章" : "还没有文章"} />
        <Pagination
          page={page}
          totalPages={totalPages}
          baseUrl="/blog"
          params={{ q: q || undefined, category: categorySlug || undefined, tag: tagSlug || undefined }}
        />
      </section>
    </div>
  );
}
