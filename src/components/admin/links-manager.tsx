"use client";

import { Check, Loader2, Pencil, Plus, X } from "lucide-react";
import Link from "next/link";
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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import { MiddleTruncation } from "@/components/middle-truncation";
import { adminApi, errorMessage } from "@/lib/admin-api";
import type { Link as LinkRecord } from "@/server/db/schema";

interface FormState {
  name: string;
  url: string;
  avatar: string;
  description: string;
  category: string;
  sortOrder: string;
  status: "pending" | "approved" | "rejected";
}

const EMPTY_FORM: FormState = {
  name: "",
  url: "",
  avatar: "",
  description: "",
  category: "",
  sortOrder: "0",
  status: "approved",
};

export function LinksManager({ links }: { links: LinkRecord[] }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<LinkRecord | null>(null);
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [pendingId, setPendingId] = useState<number | null>(null);
  const [error, setError] = useState("");

  function openCreate() {
    setEditing(null);
    setForm(EMPTY_FORM);
    setError("");
    setOpen(true);
  }

  function openEdit(link: LinkRecord) {
    setEditing(link);
    setForm({
      name: link.name,
      url: link.url,
      avatar: link.avatar,
      description: link.description,
      category: link.category,
      sortOrder: String(link.sortOrder),
      status: link.status,
    });
    setError("");
    setOpen(true);
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    setSaving(true);
    setError("");
    const payload = {
      name: form.name.trim(),
      url: form.url.trim(),
      avatar: form.avatar.trim(),
      description: form.description.trim(),
      category: form.category.trim(),
      sortOrder: Number(form.sortOrder) || 0,
      status: form.status,
    };
    try {
      if (editing) {
        await adminApi.patch(`/api/v1/admin/links/${editing.id}`, payload);
        toast.success("友链已更新");
      } else {
        await adminApi.post("/api/v1/admin/links", payload);
        toast.success("友链已添加");
      }
      setOpen(false);
      router.refresh();
    } catch (err) {
      setError(errorMessage(err, "保存失败"));
    } finally {
      setSaving(false);
    }
  }

  async function updateStatus(link: LinkRecord, status: "approved" | "rejected") {
    if (pendingId !== null) return;
    setPendingId(link.id);
    try {
      await adminApi.patch(`/api/v1/admin/links/${link.id}`, { status });
      toast.success(status === "approved" ? "已通过" : "已拒绝");
      router.refresh();
    } catch (err) {
      toast.error(errorMessage(err, "操作失败"));
    } finally {
      setPendingId(null);
    }
  }

  async function removeLink(link: LinkRecord) {
    await adminApi.delete(`/api/v1/admin/links/${link.id}`);
    toast.success("友链已删除");
    router.refresh();
  }

  return (
    <>
      <div className="flex justify-end">
        <Button onClick={openCreate}>
          <Plus aria-hidden="true" />
          添加友链
        </Button>
      </div>

      <div className="rounded-lg border bg-card">
        {links.length === 0 ? (
          <EmptyState text="没有找到符合条件的友链" />
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>名称</TableHead>
                <TableHead>网址</TableHead>
                <TableHead>分类</TableHead>
                <TableHead className="text-right">排序</TableHead>
                <TableHead>状态</TableHead>
                <TableHead className="text-right">操作</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {links.map((link) => (
                <TableRow key={link.id}>
                  <TableCell className="max-w-[14rem]">
                    <div className="flex items-center gap-2">
                      {link.avatar ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={link.avatar}
                          alt=""
                          className="size-6 shrink-0 rounded-full border object-cover"
                        />
                      ) : null}
                      <span className="truncate">{link.name}</span>
                    </div>
                    {link.description ? (
                      <p className="mt-0.5 truncate text-xs text-muted-foreground">
                        {link.description}
                      </p>
                    ) : null}
                  </TableCell>
                  <TableCell className="max-w-[12rem]">
                    <Link
                      href={link.url}
                      target="_blank"
                      rel="noreferrer nofollow"
                      className="block font-mono text-xs underline-offset-4 hover:underline"
                    >
                      <MiddleTruncation>{link.url}</MiddleTruncation>
                    </Link>
                  </TableCell>
                  <TableCell className="text-sm whitespace-nowrap text-muted-foreground">
                    {link.category || "—"}
                  </TableCell>
                  <TableCell className="text-right font-mono text-xs tabular-nums">
                    {link.sortOrder}
                  </TableCell>
                  <TableCell>
                    <StatusBadge status={link.status} />
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center justify-end gap-1 whitespace-nowrap">
                      {link.status !== "approved" ? (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => void updateStatus(link, "approved")}
                          disabled={pendingId !== null}
                        >
                          {pendingId === link.id ? (
                            <Loader2 className="animate-spin" aria-hidden="true" />
                          ) : (
                            <Check aria-hidden="true" />
                          )}
                          通过
                        </Button>
                      ) : null}
                      {link.status !== "rejected" ? (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => void updateStatus(link, "rejected")}
                          disabled={pendingId !== null}
                          className="text-muted-foreground"
                        >
                          <X aria-hidden="true" />
                          拒绝
                        </Button>
                      ) : null}
                      <Button variant="ghost" size="sm" onClick={() => openEdit(link)}>
                        <Pencil aria-hidden="true" />
                        编辑
                      </Button>
                      <ConfirmDialog
                        title="删除友链"
                        description={`确定要删除友链「${link.name}」吗？`}
                        onConfirm={() => removeLink(link)}
                      />
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editing ? "编辑友链" : "添加友链"}</DialogTitle>
            <DialogDescription>网址需要以 http:// 或 https:// 开头。</DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="link-name">名称</Label>
              <Input
                id="link-name"
                value={form.name}
                onChange={(event) => setForm({ ...form, name: event.target.value })}
                placeholder="站点名称"
                required
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="link-url">网址</Label>
              <Input
                id="link-url"
                value={form.url}
                onChange={(event) => setForm({ ...form, url: event.target.value })}
                placeholder="https://example.com"
                className="font-mono text-sm"
                required
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="link-avatar">头像地址</Label>
              <Input
                id="link-avatar"
                value={form.avatar}
                onChange={(event) => setForm({ ...form, avatar: event.target.value })}
                placeholder="https://example.com/avatar.png"
                className="font-mono text-sm"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="link-description">描述</Label>
              <Textarea
                id="link-description"
                value={form.description}
                onChange={(event) => setForm({ ...form, description: event.target.value })}
                placeholder="一句话介绍"
                className="min-h-16"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="link-category">分类</Label>
                <Input
                  id="link-category"
                  value={form.category}
                  onChange={(event) => setForm({ ...form, category: event.target.value })}
                  placeholder="例如：技术"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="link-sort">排序</Label>
                <Input
                  id="link-sort"
                  type="number"
                  value={form.sortOrder}
                  onChange={(event) => setForm({ ...form, sortOrder: event.target.value })}
                  className="font-mono text-sm"
                />
              </div>
            </div>

            {error ? <p className="text-sm text-destructive">{error}</p> : null}

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                取消
              </Button>
              <Button type="submit" disabled={saving}>
                {saving ? <Loader2 className="animate-spin" aria-hidden="true" /> : null}
                {saving ? "保存中…" : "保存"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
