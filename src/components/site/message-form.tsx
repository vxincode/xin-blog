"use client";

import { useRouter } from "next/navigation";
import * as React from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

const STORAGE_KEY = "blog:comment-author";

/** 留言 / 评论表单 */
export function MessageForm({ postId, title = "写留言" }: { postId?: number; title?: string }) {
  const router = useRouter();
  const [pending, setPending] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [nickname, setNickname] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [website, setWebsite] = React.useState("");

  // 记住上次填写的称呼信息
  React.useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "null") as
        | { nickname?: string; email?: string; website?: string }
        | null;
      if (saved) {
        setNickname(saved.nickname ?? "");
        setEmail(saved.email ?? "");
        setWebsite(saved.website ?? "");
      }
    } catch {
      // 忽略
    }
  }, []);

  const onSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const content = new FormData(form).get("content");

    setPending(true);
    setError(null);
    try {
      const response = await fetch("/api/v1/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          postId: postId ?? null,
          nickname,
          email,
          website,
          content,
        }),
      });
      const json = (await response.json()) as {
        message?: string;
        data?: { pending?: boolean };
      };
      if (!response.ok) {
        setError(json.message ?? "提交失败");
        return;
      }

      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify({ nickname, email, website }));
      } catch {
        // 忽略
      }
      form.reset();
      toast.success(json.data?.pending ? "已提交，审核通过后显示" : "留言成功");
      router.refresh();
    } catch {
      setError("网络错误，请稍后再试");
    } finally {
      setPending(false);
    }
  };

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <p className="font-mono text-xs tracking-wider text-muted-foreground uppercase">{title}</p>

      <div className="grid gap-3 sm:grid-cols-3">
        <div className="space-y-1.5">
          <Label htmlFor="message-nickname">昵称 *</Label>
          <Input
            id="message-nickname"
            name="nickname"
            value={nickname}
            onChange={(event) => setNickname(event.target.value)}
            required
            maxLength={40}
            placeholder="怎么称呼你"
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="message-email">邮箱</Label>
          <Input
            id="message-email"
            name="email"
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            maxLength={120}
            placeholder="不会公开"
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="message-website">网站</Label>
          <Input
            id="message-website"
            name="website"
            type="url"
            value={website}
            onChange={(event) => setWebsite(event.target.value)}
            maxLength={200}
            placeholder="https://"
          />
        </div>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="message-content">内容 *</Label>
        <Textarea
          id="message-content"
          name="content"
          required
          maxLength={1000}
          rows={4}
          placeholder="想说什么都可以…"
        />
      </div>

      {error ? <p className="text-sm text-destructive">{error}</p> : null}

      <Button type="submit" disabled={pending}>
        {pending ? "提交中…" : "提交"}
      </Button>
    </form>
  );
}
