"use client";

import { Loader2, Pencil, Send, Undo2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/admin/confirm-dialog";
import { EmptyState } from "@/components/admin/empty-state";
import { StatusBadge } from "@/components/admin/status-badge";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { adminApi, errorMessage } from "@/lib/admin-api";
import { formatDateTime } from "@/lib/utils";
import type { PostSummary } from "@/server/services/posts";

export function PostsTable({ posts }: { posts: PostSummary[] }) {
  const router = useRouter();
  const [pendingId, setPendingId] = useState<number | null>(null);

  async function toggleStatus(post: PostSummary) {
    if (pendingId !== null) return;
    const next = post.status === "published" ? "draft" : "published";
    setPendingId(post.id);
    try {
      await adminApi.patch(`/api/v1/admin/posts/${post.id}`, { status: next });
      toast.success(next === "published" ? "文章已发布" : "文章已撤回为草稿");
      router.refresh();
    } catch (err) {
      toast.error(errorMessage(err, "更新状态失败"));
    } finally {
      setPendingId(null);
    }
  }

  async function removePost(post: PostSummary) {
    await adminApi.delete(`/api/v1/admin/posts/${post.id}`);
    toast.success("文章已删除");
    router.refresh();
  }

  if (posts.length === 0) {
    return <EmptyState text="没有找到符合条件的文章" />;
  }

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>标题</TableHead>
          <TableHead>分类</TableHead>
          <TableHead>状态</TableHead>
          <TableHead className="text-right">浏览</TableHead>
          <TableHead className="text-right">发布时间</TableHead>
          <TableHead className="text-right">操作</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {posts.map((post) => (
          <TableRow key={post.id}>
            <TableCell className="max-w-[18rem]">
              <div className="flex items-center gap-2">
                <Link
                  href={`/admin/posts/${post.id}/edit`}
                  className="truncate underline-offset-4 hover:underline"
                  title={post.title}
                >
                  {post.title}
                </Link>
                {post.status === "published" ? (
                  <Link
                    href={`/blog/${post.slug}`}
                    target="_blank"
                    rel="noreferrer"
                    className="shrink-0 font-mono text-xs text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
                  >
                    查看
                  </Link>
                ) : null}
              </div>
              <p className="mt-0.5 truncate font-mono text-xs text-muted-foreground">
                /{post.slug}
              </p>
            </TableCell>
            <TableCell className="text-sm text-muted-foreground">
              {post.category?.name ?? "无分类"}
            </TableCell>
            <TableCell>
              <StatusBadge status={post.status} />
            </TableCell>
            <TableCell className="text-right font-mono text-xs tabular-nums">
              {post.views}
            </TableCell>
            <TableCell className="text-right font-mono text-xs text-muted-foreground">
              {formatDateTime(post.publishedAt ?? post.updatedAt)}
            </TableCell>
            <TableCell>
              <div className="flex items-center justify-end gap-1">
                <Button asChild variant="ghost" size="sm">
                  <Link href={`/admin/posts/${post.id}/edit`}>
                    <Pencil aria-hidden="true" />
                    编辑
                  </Link>
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => toggleStatus(post)}
                  disabled={pendingId !== null}
                  className="text-muted-foreground"
                >
                  {pendingId === post.id ? (
                    <Loader2 className="animate-spin" aria-hidden="true" />
                  ) : post.status === "published" ? (
                    <Undo2 aria-hidden="true" />
                  ) : (
                    <Send aria-hidden="true" />
                  )}
                  {post.status === "published" ? "撤回" : "发布"}
                </Button>
                <ConfirmDialog
                  title="删除文章"
                  description={`确定要删除《${post.title}》吗？该操作不可恢复。`}
                  onConfirm={() => removePost(post)}
                />
              </div>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
