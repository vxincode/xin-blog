"use client";

import { Loader2, MessageSquare, Reply, Send, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/admin/confirm-dialog";
import { EmptyState } from "@/components/admin/empty-state";
import { StatusBadge } from "@/components/admin/status-badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { adminApi, errorMessage } from "@/lib/admin-api";
import { formatDateTime } from "@/lib/utils";
import type { MessageNode } from "@/server/services/messages";

/** 后台可见的留言：邮箱字段由接口返回时才有 */
type AdminMessage = MessageNode & { email?: string };

export function MessagesManager({
  messages,
  postTitles,
}: {
  messages: AdminMessage[];
  /** postId -> 文章标题 */
  postTitles: Record<string, string>;
}) {
  const router = useRouter();
  const [pendingId, setPendingId] = useState<number | null>(null);
  const [replying, setReplying] = useState<AdminMessage | null>(null);
  const [replyContent, setReplyContent] = useState("");
  const [replySubmitting, setReplying_] = useState(false);
  const [replyError, setReplyError] = useState("");

  async function updateStatus(message: MessageNode, status: "pending" | "approved" | "spam") {
    if (pendingId !== null) return;
    setPendingId(message.id);
    try {
      await adminApi.patch(`/api/v1/admin/messages/${message.id}`, { status });
      toast.success(
        status === "approved" ? "已通过审核" : status === "spam" ? "已标记为垃圾" : "已转为待审核",
      );
      router.refresh();
    } catch (err) {
      toast.error(errorMessage(err, "操作失败"));
    } finally {
      setPendingId(null);
    }
  }

  async function handleReply(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!replying || replySubmitting) return;
    if (!replyContent.trim()) {
      setReplyError("请填写回复内容");
      return;
    }
    setReplying_(true);
    setReplyError("");
    try {
      await adminApi.post(`/api/v1/admin/messages/${replying.id}/reply`, {
        content: replyContent.trim(),
      });
      toast.success("回复已发布");
      setReplying(null);
      setReplyContent("");
      router.refresh();
    } catch (err) {
      setReplyError(errorMessage(err, "回复失败"));
    } finally {
      setReplying_(false);
    }
  }

  async function removeMessage(message: MessageNode) {
    await adminApi.delete(`/api/v1/admin/messages/${message.id}`);
    toast.success("留言已删除");
    router.refresh();
  }

  if (messages.length === 0) {
    return (
      <div className="rounded-lg border bg-card">
        <EmptyState text="没有找到符合条件的留言" />
      </div>
    );
  }

  return (
    <>
      <div className="flex flex-col gap-4">
        {messages.map((message) => (
          <article key={message.id} className="rounded-lg border bg-card p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm font-medium">{message.nickname}</span>
                <span className="font-mono text-xs text-muted-foreground">
                  {message.email || "—"}
                </span>
                <StatusBadge status={message.status} />
                <span className="font-mono text-xs text-muted-foreground">
                  {message.postId
                    ? `文章：${postTitles[String(message.postId)] ?? `#${message.postId}`}`
                    : "留言板"}
                </span>
              </div>
              <div className="flex items-center gap-2 font-mono text-xs text-muted-foreground">
                <span>{formatDateTime(message.createdAt)}</span>
              </div>
            </div>

            <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed">{message.content}</p>

            <div className="mt-3 flex flex-wrap items-center gap-1 border-t border-line pt-3">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => void updateStatus(message, "approved")}
                disabled={pendingId !== null}
              >
                {pendingId === message.id ? (
                  <Loader2 className="animate-spin" aria-hidden="true" />
                ) : (
                  <Send aria-hidden="true" />
                )}
                通过
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => void updateStatus(message, "spam")}
                disabled={pendingId !== null}
                className="text-muted-foreground"
              >
                <Trash2 aria-hidden="true" />
                标记为垃圾
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setReplying(message);
                  setReplyContent("");
                  setReplyError("");
                }}
              >
                <Reply aria-hidden="true" />
                回复
              </Button>
              <ConfirmDialog
                title="删除留言"
                description="确定要删除这条留言吗？该操作不可恢复。"
                onConfirm={() => removeMessage(message)}
              />
            </div>

            {message.replies.length > 0 ? (
              <ul className="mt-3 flex flex-col gap-2 border-l border-line pl-3">
                {message.replies.map((reply) => (
                  <li key={reply.id}>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm">{reply.nickname}</span>
                      {reply.isAdmin ? (
                        <span className="tag-chip">管理员</span>
                      ) : null}
                      <span className="font-mono text-xs text-muted-foreground">
                        {formatDateTime(reply.createdAt)}
                      </span>
                    </div>
                    <p className="mt-0.5 whitespace-pre-wrap text-sm text-muted-foreground">
                      {reply.content}
                    </p>
                  </li>
                ))}
              </ul>
            ) : null}
          </article>
        ))}
      </div>

      <Dialog open={replying !== null} onOpenChange={(next) => !next && setReplying(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>回复留言</DialogTitle>
            <DialogDescription>
              <span className="inline-flex items-center gap-1">
                <MessageSquare className="size-3.5" aria-hidden="true" />
                {replying?.nickname}：{replying?.content.slice(0, 40)}
              </span>
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleReply} className="flex flex-col gap-4">
            <Textarea
              value={replyContent}
              onChange={(event) => setReplyContent(event.target.value)}
              placeholder="写下你的回复…"
              className="min-h-24"
              required
            />

            {replyError ? <p className="text-sm text-destructive">{replyError}</p> : null}

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setReplying(null)}>
                取消
              </Button>
              <Button type="submit" disabled={replySubmitting}>
                {replySubmitting ? <Loader2 className="animate-spin" aria-hidden="true" /> : null}
                {replySubmitting ? "发送中…" : "发送回复"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
