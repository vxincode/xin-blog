"use client";

import { Image as ImageIcon, Images, Loader2, Pencil, Pin, Plus, Upload, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/admin/confirm-dialog";
import { EmptyState } from "@/components/admin/empty-state";
import { MediaPicker } from "@/components/admin/media-picker";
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
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { adminApi, errorMessage } from "@/lib/admin-api";
import { formatDateTime } from "@/lib/utils";
import type { Moment } from "@/server/db/schema";

interface FormState {
  content: string;
  images: string[];
  location: string;
  mood: string;
  pinned: boolean;
}

const EMPTY_FORM: FormState = {
  content: "",
  images: [],
  location: "",
  mood: "",
  pinned: false,
};

export function MomentsManager({ moments }: { moments: Moment[] }) {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Moment | null>(null);
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [imageInput, setImageInput] = useState("");
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [error, setError] = useState("");

  function openCreate() {
    setEditing(null);
    setForm(EMPTY_FORM);
    setImageInput("");
    setError("");
    setOpen(true);
  }

  function openEdit(moment: Moment) {
    setEditing(moment);
    setForm({
      content: moment.content,
      images: [...moment.images],
      location: moment.location,
      mood: moment.mood,
      pinned: moment.pinned,
    });
    setImageInput("");
    setError("");
    setOpen(true);
  }

  async function handleUpload(files: FileList | null) {
    if (!files || files.length === 0) return;
    setUploading(true);
    try {
      const urls: string[] = [];
      for (const file of Array.from(files).slice(0, 9)) {
        const result = await adminApi.upload<{ url: string }>(file);
        urls.push(result.url);
      }
      setForm((current) => ({ ...current, images: [...current.images, ...urls].slice(0, 9) }));
      toast.success("图片已上传");
    } catch (err) {
      toast.error(errorMessage(err, "图片上传失败"));
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  function addImageByUrl() {
    const url = imageInput.trim();
    if (!url) return;
    setForm((current) => ({ ...current, images: [...current.images, url].slice(0, 9) }));
    setImageInput("");
  }

  function addImageFromLibrary(url: string) {
    setForm((current) => {
      if (current.images.includes(url)) return current;
      if (current.images.length >= 9) {
        toast.error("最多 9 张图片");
        return current;
      }
      return { ...current, images: [...current.images, url] };
    });
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    if (!form.content.trim()) {
      setError("请填写内容");
      return;
    }
    setSaving(true);
    setError("");
    const payload = {
      content: form.content.trim(),
      images: form.images,
      location: form.location.trim(),
      mood: form.mood.trim(),
      pinned: form.pinned,
    };
    try {
      if (editing) {
        await adminApi.patch(`/api/v1/admin/moments/${editing.id}`, payload);
        toast.success("说说已更新");
      } else {
        await adminApi.post("/api/v1/admin/moments", payload);
        toast.success("说说已发布");
      }
      setOpen(false);
      router.refresh();
    } catch (err) {
      setError(errorMessage(err, "保存失败"));
    } finally {
      setSaving(false);
    }
  }

  async function removeMoment(moment: Moment) {
    await adminApi.delete(`/api/v1/admin/moments/${moment.id}`);
    toast.success("说说已删除");
    router.refresh();
  }

  return (
    <>
      <div className="flex justify-end">
        <Button onClick={openCreate}>
          <Plus aria-hidden="true" />
          发表说说
        </Button>
      </div>

      <div className="rounded-lg border bg-card">
        {moments.length === 0 ? (
          <EmptyState text="还没有说说" />
        ) : (
          <ul className="divide-y divide-line">
            {moments.map((moment) => (
              <li key={moment.id} className="flex flex-col gap-2 px-4 py-3">
                <div className="flex items-start justify-between gap-3">
                  <p className="line-clamp-3 max-w-2xl whitespace-pre-wrap text-sm">
                    {moment.content}
                  </p>
                  <div className="flex shrink-0 items-center gap-1">
                    <Button variant="ghost" size="sm" onClick={() => openEdit(moment)}>
                      <Pencil aria-hidden="true" />
                      编辑
                    </Button>
                    <ConfirmDialog
                      title="删除说说"
                      description="确定要删除这条说说吗？该操作不可恢复。"
                      onConfirm={() => removeMoment(moment)}
                    />
                  </div>
                </div>

                {moment.images.length > 0 ? (
                  <div className="flex flex-wrap items-center gap-2">
                    {moment.images.map((image) => (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        key={image}
                        src={image}
                        alt=""
                        className="size-12 rounded border object-cover"
                      />
                    ))}
                    <span className="font-mono text-xs text-muted-foreground">
                      {moment.images.length} 张图片
                    </span>
                  </div>
                ) : null}

                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-xs text-muted-foreground">
                  {moment.location ? <span>位置：{moment.location}</span> : null}
                  {moment.mood ? <span>心情：{moment.mood}</span> : null}
                  {moment.pinned ? (
                    <span className="inline-flex items-center gap-1">
                      <Pin className="size-3" aria-hidden="true" />
                      置顶
                    </span>
                  ) : null}
                  <span>{formatDateTime(moment.createdAt)}</span>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle>{editing ? "编辑说说" : "发表说说"}</DialogTitle>
            <DialogDescription>最多可以上传 9 张图片。</DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="moment-content">内容</Label>
              <Textarea
                id="moment-content"
                value={form.content}
                onChange={(event) => setForm({ ...form, content: event.target.value })}
                placeholder="今天想说点什么…"
                className="min-h-24"
                required
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <Label>图片</Label>
              {form.images.length > 0 ? (
                <div className="flex flex-wrap gap-2">
                  {form.images.map((image) => (
                    <div key={image} className="relative">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={image}
                        alt=""
                        className="size-16 rounded border object-cover"
                      />
                      <button
                        type="button"
                        aria-label="移除图片"
                        onClick={() =>
                          setForm((current) => ({
                            ...current,
                            images: current.images.filter((item) => item !== image),
                          }))
                        }
                        className="absolute -right-1.5 -top-1.5 rounded-full border bg-background p-0.5 text-muted-foreground hover:text-foreground"
                      >
                        <X className="size-3" />
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="font-mono text-xs text-muted-foreground">还没有图片</p>
              )}

              <div className="flex gap-2">
                <Input
                  value={imageInput}
                  onChange={(event) => setImageInput(event.target.value)}
                  placeholder="图片地址（可选）"
                  className="font-mono text-sm"
                />
                <Button type="button" variant="outline" onClick={addImageByUrl}>
                  <ImageIcon aria-hidden="true" />
                  添加
                </Button>
              </div>

              <input
                ref={fileInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp,image/gif,image/avif"
                multiple
                className="hidden"
                onChange={(event) => void handleUpload(event.target.files)}
              />
              <Button
                type="button"
                variant="outline"
                className="w-fit"
                onClick={() => fileInputRef.current?.click()}
                disabled={uploading}
              >
                {uploading ? (
                  <Loader2 className="animate-spin" aria-hidden="true" />
                ) : (
                  <Upload aria-hidden="true" />
                )}
                {uploading ? "上传中…" : "上传图片"}
              </Button>
              <Button type="button" variant="outline" className="w-fit" onClick={() => setPickerOpen(true)}>
                <Images aria-hidden="true" />
                从媒体库选择
              </Button>
              <MediaPicker
                open={pickerOpen}
                onOpenChange={setPickerOpen}
                onSelect={(media) => addImageFromLibrary(media.url)}
                title="选择说说图片"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="moment-location">位置</Label>
                <Input
                  id="moment-location"
                  value={form.location}
                  onChange={(event) => setForm({ ...form, location: event.target.value })}
                  placeholder="例如：上海"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="moment-mood">心情</Label>
                <Input
                  id="moment-mood"
                  value={form.mood}
                  onChange={(event) => setForm({ ...form, mood: event.target.value })}
                  placeholder="例如：开心"
                />
              </div>
            </div>

            <div className="flex items-center justify-between rounded-md border px-3 py-2">
              <Label htmlFor="moment-pinned" className="font-normal">
                置顶
              </Label>
              <Switch
                id="moment-pinned"
                checked={form.pinned}
                onCheckedChange={(checked) => setForm({ ...form, pinned: checked })}
              />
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
