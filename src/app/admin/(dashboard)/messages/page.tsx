import type { Metadata } from "next";
import { FilterChips } from "@/components/admin/filter-chips";
import { FilterSelect } from "@/components/admin/filter-select";
import { MessagesManager } from "@/components/admin/messages-manager";
import { PageHeader } from "@/components/admin/page-header";
import { Pagination } from "@/components/site/pagination";
import { listMessages } from "@/server/services/messages";
import { listPosts } from "@/server/services/posts";

export const metadata: Metadata = {
  title: "留言",
};

const PAGE_SIZE = 20;

export default async function AdminMessagesPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string; status?: string; scope?: string; postId?: string }>;
}) {
  const params = await searchParams;
  const page = Math.max(1, Number(params.page) || 1);
  const status =
    params.status === "pending" || params.status === "approved" || params.status === "spam"
      ? params.status
      : "all";
  const scope =
    params.scope === "all" || params.scope === "post" ? params.scope : "guestbook";
  const selectedPostId = Number(params.postId) || null;

  const posts = await listPosts({ status: "published", pageSize: 100 });
  const effectivePostId = scope === "post" ? (selectedPostId ?? posts.items[0]?.id ?? null) : null;

  const result =
    scope === "post" && effectivePostId === null
      ? { items: [], total: 0, pageSize: PAGE_SIZE }
      : await listMessages({
          all: scope === "all",
          postId: scope === "post" ? effectivePostId : null,
          status,
          page,
          pageSize: PAGE_SIZE,
        });

  const totalPages = Math.max(1, Math.ceil(result.total / PAGE_SIZE));
  const postTitles = Object.fromEntries(posts.items.map((post) => [String(post.id), post.title]));

  const keep = {
    status: status === "all" ? undefined : status,
    scope: scope === "guestbook" ? undefined : scope,
    postId: scope === "post" && selectedPostId ? String(selectedPostId) : undefined,
  };

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="留言" description={`共 ${result.total} 条留言，邮箱仅后台可见。`} />

      <div className="rounded-lg border bg-card p-4">
        <div className="flex flex-wrap items-center gap-3">
          <FilterChips
            baseUrl="/admin/messages"
            param="scope"
            value={scope}
            omitValue="guestbook"
            options={[
              { value: "guestbook", label: "留言板" },
              { value: "post", label: "文章评论" },
              { value: "all", label: "全部" },
            ]}
            keep={{ status: status === "all" ? undefined : status }}
          />
          <FilterChips
            baseUrl="/admin/messages"
            param="status"
            value={status}
            options={[
              { value: "all", label: "全部状态" },
              { value: "pending", label: "待审核" },
              { value: "approved", label: "已通过" },
              { value: "spam", label: "垃圾" },
            ]}
            keep={{
              scope: scope === "guestbook" ? undefined : scope,
              postId: scope === "post" && selectedPostId ? String(selectedPostId) : undefined,
            }}
          />
          {scope === "post" ? (
            <FilterSelect
              baseUrl="/admin/messages"
              param="postId"
              value={effectivePostId ? String(effectivePostId) : ""}
              allLabel="选择文章"
              options={posts.items.map((post) => ({
                value: String(post.id),
                label: post.title,
              }))}
              keep={{ status: status === "all" ? undefined : status, scope: "post" }}
            />
          ) : null}
        </div>
      </div>

      <MessagesManager messages={result.items} postTitles={postTitles} />

      <Pagination
        page={page}
        totalPages={totalPages}
        baseUrl="/admin/messages"
        params={keep}
      />
    </div>
  );
}
