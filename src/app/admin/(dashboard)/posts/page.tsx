import { Plus, Search } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { FilterChips } from "@/components/admin/filter-chips";
import { FilterSelect } from "@/components/admin/filter-select";
import { PageHeader } from "@/components/admin/page-header";
import { Panel } from "@/components/admin/panel";
import { PostsTable } from "@/components/admin/posts-table";
import { Pagination } from "@/components/site/pagination";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { listCategories } from "@/server/services/categories";
import { listPosts } from "@/server/services/posts";

export const metadata: Metadata = {
  title: "文章",
};

const PAGE_SIZE = 20;

export default async function AdminPostsPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string; status?: string; category?: string; q?: string }>;
}) {
  const params = await searchParams;
  const page = Math.max(1, Number(params.page) || 1);
  const status =
    params.status === "published" || params.status === "draft" ? params.status : "all";
  const category = params.category ?? "";
  const q = params.q?.trim() ?? "";

  const [{ items, total, pageSize }, categories] = await Promise.all([
    listPosts({
      page,
      pageSize: PAGE_SIZE,
      status,
      categorySlug: category || undefined,
      q: q || undefined,
    }),
    listCategories(),
  ]);

  const keep = { status: status === "all" ? undefined : status, category: category || undefined, q: q || undefined };
  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="文章"
        description={`共 ${total} 篇文章。`}
        action={
          <Button asChild>
            <Link href="/admin/posts/new">
              <Plus aria-hidden="true" />
              写文章
            </Link>
          </Button>
        }
      />

      <Panel className="flex flex-col gap-3 p-4">
        <form action="/admin/posts" method="get" className="flex gap-2">
          {status !== "all" ? <input type="hidden" name="status" value={status} /> : null}
          {category ? <input type="hidden" name="category" value={category} /> : null}
          <Input
            name="q"
            defaultValue={q}
            placeholder="搜索标题或内容…"
            aria-label="搜索文章"
            className="flex-1"
          />
          <Button type="submit" variant="outline">
            <Search aria-hidden="true" />
            搜索
          </Button>
        </form>

        <div className="flex flex-wrap items-center gap-3">
          <FilterChips
            baseUrl="/admin/posts"
            param="status"
            value={status}
            options={[
              { value: "all", label: "全部" },
              { value: "published", label: "已发布" },
              { value: "draft", label: "草稿" },
            ]}
            keep={{ category: category || undefined, q: q || undefined }}
          />
          <FilterSelect
            baseUrl="/admin/posts"
            param="category"
            value={category}
            allLabel="全部分类"
            options={categories.map((item) => ({ value: item.slug, label: item.name }))}
            keep={{ status: status === "all" ? undefined : status, q: q || undefined }}
          />
        </div>
      </Panel>

      <Panel>
        <PostsTable posts={items} />
        <Pagination
          page={page}
          totalPages={totalPages}
          baseUrl="/admin/posts"
          params={{ status: status === "all" ? undefined : status, category: category || undefined, q: q || undefined }}
        />
      </Panel>
    </div>
  );
}
