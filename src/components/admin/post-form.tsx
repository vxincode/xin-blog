"use client";

import { Images, Loader2, Save, Upload, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { MarkdownEditor } from "@/components/admin/markdown-editor";
import { MediaPicker } from "@/components/admin/media-picker";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { adminApi, errorMessage } from "@/lib/admin-api";
import type { CategoryWithCount } from "@/server/services/categories";
import type { PostDetail } from "@/server/services/posts";

const NO_CATEGORY = "__none__";

/** Date → <input type="datetime-local"> 的本地时间字符串 */
function toLocalInput(date: Date): string {
  const pad = (value: number) => String(value).padStart(2, "0");
  return [
    `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`,
    `${pad(date.getHours())}:${pad(date.getMinutes())}`,
  ].join("T");
}

export function PostForm({
  post,
  categories,
}: {
  post?: PostDetail;
  categories: CategoryWithCount[];
}) {
  const router = useRouter();
  const coverInputRef = useRef<HTMLInputElement>(null);

  const [title, setTitle] = useState(post?.title ?? "");
  const [slug, setSlug] = useState(post?.slug ?? "");
  const [categoryId, setCategoryId] = useState(
    post?.categoryId ? String(post.categoryId) : NO_CATEGORY,
  );
  const [tags, setTags] = useState<string[]>(post?.tags.map((tag) => tag.name) ?? []);
  const [tagInput, setTagInput] = useState("");
  const [excerpt, setExcerpt] = useState(post?.excerpt ?? "");
  const [cover, setCover] = useState(post?.cover ?? "");
  const [content, setContent] = useState(post?.content ?? "");
  const [pinned, setPinned] = useState(post?.pinned ?? false);
  const [status, setStatus] = useState<"draft" | "published">(post?.status ?? "draft");
  const [publishedAt, setPublishedAt] = useState("");
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [coverPickerOpen, setCoverPickerOpen] = useState(false);

  // 发布时间在浏览器本地时区展示，避免服务端与客户端时区不一致
  useEffect(() => {
    if (post?.publishedAt) setPublishedAt(toLocalInput(new Date(post.publishedAt)));
  }, [post?.publishedAt]);

  function commitTag(raw: string) {
    const value = raw.trim().replace(/[,，]$/, "").trim();
    if (!value) return;
    setTags((current) =>
      current.includes(value) || current.length >= 10 ? current : [...current, value],
    );
    setTagInput("");
  }

  function handleTagInputChange(next: string) {
    const parts = next.split(/[,，]/);
    if (parts.length > 1) {
      const [first, ...rest] = parts;
      setTagInput(first);
      rest.forEach((part) => commitTag(part));
      return;
    }
    setTagInput(next);
  }

  async function handleCoverUpload(file: File | undefined) {
    if (!file) return;
    setUploading(true);
    try {
      const result = await adminApi.upload<{ url: string }>(file);
      setCover(result.url);
      toast.success("封面已上传");
    } catch (err) {
      toast.error(errorMessage(err, "封面上传失败"));
    } finally {
      setUploading(false);
      if (coverInputRef.current) coverInputRef.current.value = "";
    }
  }

  async function handleSave(nextStatus?: "draft" | "published") {
    if (saving) return;
    if (!title.trim()) {
      toast.error("请填写标题");
      return;
    }
    const finalStatus = nextStatus ?? status;
    setSaving(true);
    try {
      const payload = {
        title: title.trim(),
        slug: slug.trim(),
        categoryId: categoryId === NO_CATEGORY ? null : Number(categoryId),
        tags,
        excerpt: excerpt.trim(),
        cover: cover.trim(),
        content,
        pinned,
        status: finalStatus,
        publishedAt: publishedAt ? new Date(publishedAt).toISOString() : null,
      };

      if (post) {
        await adminApi.patch(`/api/v1/admin/posts/${post.id}`, payload);
        toast.success("文章已保存");
      } else {
        await adminApi.post("/api/v1/admin/posts", payload);
        toast.success("文章已创建");
      }
      router.push("/admin/posts");
      router.refresh();
    } catch (err) {
      toast.error(errorMessage(err, "保存失败"));
      setSaving(false);
    }
  }

  return (
    <form
      className="flex flex-col gap-6"
      onSubmit={(event) => {
        event.preventDefault();
        void handleSave();
      }}
    >
      <section className="rounded-lg border bg-card p-4">
        <h2 className="mb-4 text-sm font-medium">基本信息</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5 sm:col-span-2">
            <Label htmlFor="post-title">标题</Label>
            <Input
              id="post-title"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="文章标题"
              required
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="post-slug">链接别名（slug）</Label>
            <Input
              id="post-slug"
              value={slug}
              onChange={(event) => setSlug(event.target.value)}
              placeholder="留空自动生成"
              className="font-mono text-sm"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="post-category">分类</Label>
            <Select value={categoryId} onValueChange={setCategoryId}>
              <SelectTrigger id="post-category">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={NO_CATEGORY}>无分类</SelectItem>
                {categories.map((category) => (
                  <SelectItem key={category.id} value={String(category.id)}>
                    {category.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="flex flex-col gap-1.5 sm:col-span-2">
            <Label htmlFor="post-tags">标签</Label>
            <div className="flex flex-wrap items-center gap-1.5">
              {tags.map((tag) => (
                <span key={tag} className="tag-chip gap-1">
                  {tag}
                  <button
                    type="button"
                    aria-label={`移除标签 ${tag}`}
                    onClick={() => setTags((current) => current.filter((item) => item !== tag))}
                    className="text-muted-foreground hover:text-foreground"
                  >
                    <X className="size-3" />
                  </button>
                </span>
              ))}
              <Input
                id="post-tags"
                value={tagInput}
                onChange={(event) => handleTagInputChange(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter" || event.key === ",") {
                    event.preventDefault();
                    commitTag(tagInput);
                  }
                }}
                onBlur={() => commitTag(tagInput)}
                placeholder="输入标签后回车或逗号分隔"
                className="h-7 w-48 flex-1"
              />
            </div>
            <p className="font-mono text-xs text-muted-foreground">最多 10 个标签</p>
          </div>
        </div>
      </section>

      <section className="rounded-lg border bg-card p-4">
        <h2 className="mb-4 text-sm font-medium">内容</h2>
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="post-excerpt">摘要</Label>
            <Textarea
              id="post-excerpt"
              value={excerpt}
              onChange={(event) => setExcerpt(event.target.value)}
              placeholder="留空则自动从正文提取"
              className="min-h-20"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="post-cover">封面</Label>
            <div className="flex gap-2">
              <Input
                id="post-cover"
                value={cover}
                onChange={(event) => setCover(event.target.value)}
                placeholder="图片地址，或点击右侧上传"
                className="font-mono text-sm"
              />
              <input
                ref={coverInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp,image/gif,image/avif"
                className="hidden"
                onChange={(event) => void handleCoverUpload(event.target.files?.[0])}
              />
              <Button
                type="button"
                variant="outline"
                onClick={() => coverInputRef.current?.click()}
                disabled={uploading}
              >
                {uploading ? (
                  <Loader2 className="animate-spin" aria-hidden="true" />
                ) : (
                  <Upload aria-hidden="true" />
                )}
                上传
              </Button>
              <Button type="button" variant="outline" onClick={() => setCoverPickerOpen(true)}>
                <Images aria-hidden="true" />
                媒体库
              </Button>
            </div>
            <MediaPicker
              open={coverPickerOpen}
              onOpenChange={setCoverPickerOpen}
              onSelect={(media) => setCover(media.url)}
              title="选择封面"
            />
            {cover ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={cover}
                alt="封面预览"
                className="mt-1 h-32 w-auto rounded-md border object-cover"
              />
            ) : null}
          </div>

          <div className="flex flex-col gap-1.5">
            <Label>正文</Label>
            <MarkdownEditor value={content} onChange={setContent} />
          </div>
        </div>
      </section>

      <section className="rounded-lg border bg-card p-4">
        <h2 className="mb-4 text-sm font-medium">发布设置</h2>
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="post-status">状态</Label>
            <Select
              value={status}
              onValueChange={(next) => setStatus(next as "draft" | "published")}
            >
              <SelectTrigger id="post-status">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="draft">草稿</SelectItem>
                <SelectItem value="published">已发布</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="post-published-at">发布时间</Label>
            <Input
              id="post-published-at"
              type="datetime-local"
              value={publishedAt}
              onChange={(event) => setPublishedAt(event.target.value)}
              className="font-mono text-sm"
            />
          </div>

          <div className="flex items-center justify-between gap-3 rounded-md border px-3 py-2 sm:mt-[22px]">
            <Label htmlFor="post-pinned" className="font-normal">
              置顶
            </Label>
            <Switch id="post-pinned" checked={pinned} onCheckedChange={setPinned} />
          </div>
        </div>
      </section>

      <div className="sticky bottom-0 flex flex-wrap items-center justify-end gap-2 border-t border-line bg-background py-3">
        <Button type="button" variant="outline" onClick={() => router.back()} disabled={saving}>
          返回
        </Button>
        <Button
          type="button"
          variant="secondary"
          onClick={() => void handleSave("draft")}
          disabled={saving}
        >
          存为草稿
        </Button>
        <Button
          type="button"
          onClick={() => void handleSave("published")}
          disabled={saving}
        >
          {saving ? <Loader2 className="animate-spin" aria-hidden="true" /> : <Save aria-hidden="true" />}
          {saving ? "保存中…" : "保存并发布"}
        </Button>
      </div>
    </form>
  );
}
