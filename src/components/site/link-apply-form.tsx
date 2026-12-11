"use client";

import * as React from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

/** 申请友链表单，提交后进入待审核 */
export function LinkApplyForm() {
  const [pending, setPending] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [done, setDone] = React.useState(false);

  const onSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);

    setPending(true);
    setError(null);
    try {
      const response = await fetch("/api/v1/links", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: data.get("name"),
          url: data.get("url"),
          avatar: data.get("avatar"),
          description: data.get("description"),
        }),
      });
      const json = (await response.json()) as { message?: string };
      if (!response.ok) {
        setError(json.message ?? "提交失败");
        return;
      }
      form.reset();
      setDone(true);
      toast.success("申请已提交，审核通过后会出现在列表里");
    } catch {
      setError("网络错误，请稍后再试");
    } finally {
      setPending(false);
    }
  };

  if (done) {
    return (
      <p className="text-sm text-muted-foreground">
        申请已提交，审核通过后会出现在友链列表里。
      </p>
    );
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="link-name">名称 *</Label>
          <Input id="link-name" name="name" required maxLength={40} placeholder="你的博客名称" />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="link-url">网址 *</Label>
          <Input
            id="link-url"
            name="url"
            type="url"
            required
            maxLength={200}
            placeholder="https://"
          />
        </div>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="link-avatar">头像地址</Label>
        <Input id="link-avatar" name="avatar" type="url" maxLength={300} placeholder="https://" />
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="link-description">简介</Label>
        <Textarea
          id="link-description"
          name="description"
          maxLength={120}
          rows={2}
          placeholder="一句话介绍你的站点"
        />
      </div>

      {error ? <p className="text-sm text-destructive">{error}</p> : null}

      <Button type="submit" disabled={pending}>
        {pending ? "提交中…" : "提交申请"}
      </Button>
    </form>
  );
}
