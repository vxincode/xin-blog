"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { StatusButton } from "@/components/status-button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { adminApi, errorMessage } from "@/lib/admin-api";

interface SmtpSettingsData {
  enabled: boolean;
  host: string;
  port: number;
  secure: boolean;
  user: string;
  pass: string;
  fromName: string;
  fromEmail: string;
  adminEmail: string;
  notifyAdminOnMessage: boolean;
  notifyVisitorOnReply: boolean;
  notifyAdminOnLink: boolean;
}

type ButtonStatus = "idle" | "loading" | "success";

const SETTINGS_URL = "/api/v1/admin/mail/settings";
const TEST_URL = "/api/v1/admin/mail/test";

/** 「设置 → 邮件」标签页：SMTP 配置、通知开关与测试邮件 */
export function SmtpSettings() {
  const [form, setForm] = useState<SmtpSettingsData | null>(null);
  const [testTo, setTestTo] = useState("");
  const [saveStatus, setSaveStatus] = useState<ButtonStatus>("idle");
  const [testStatus, setTestStatus] = useState<ButtonStatus>("idle");

  useEffect(() => {
    let active = true;
    adminApi
      .get<SmtpSettingsData>(SETTINGS_URL)
      .then((data) => {
        if (active) setForm(data);
      })
      .catch((err) => {
        toast.error(errorMessage(err, "读取邮件设置失败"));
      });
    return () => {
      active = false;
    };
  }, []);

  // 成功态停留 1.5 秒后回到 idle
  useEffect(() => {
    if (saveStatus !== "success") return;
    const timer = window.setTimeout(() => setSaveStatus("idle"), 1500);
    return () => window.clearTimeout(timer);
  }, [saveStatus]);

  useEffect(() => {
    if (testStatus !== "success") return;
    const timer = window.setTimeout(() => setTestStatus("idle"), 1500);
    return () => window.clearTimeout(timer);
  }, [testStatus]);

  function update<K extends keyof SmtpSettingsData>(key: K, value: SmtpSettingsData[K]) {
    setForm((current) => (current ? { ...current, [key]: value } : current));
  }

  async function handleSave() {
    if (!form) return;
    setSaveStatus("loading");
    try {
      const saved = await adminApi.put<SmtpSettingsData>(SETTINGS_URL, {
        ...form,
        port: Number(form.port),
      });
      setForm(saved);
      toast.success("邮件设置已保存");
      setSaveStatus("success");
    } catch (err) {
      toast.error(errorMessage(err, "保存失败"));
      setSaveStatus("idle");
    }
  }

  async function handleTest() {
    if (!form) return;
    setTestStatus("loading");
    try {
      // 用表单里当前填写的配置发送，不会保存
      const result = await adminApi.post<{ ok: boolean; message: string }>(TEST_URL, {
        to: testTo.trim(),
        settings: { ...form, port: Number(form.port) },
      });
      if (result.ok) {
        toast.success(result.message);
        setTestStatus("success");
      } else {
        toast.error(result.message);
        setTestStatus("idle");
      }
    } catch (err) {
      toast.error(errorMessage(err, "测试邮件发送失败"));
      setTestStatus("idle");
    }
  }

  if (!form) {
    return (
      <section className="rounded-lg border bg-card p-4">
        <h2 className="text-sm font-medium">邮件</h2>
        <p className="mt-0.5 font-mono text-xs text-muted-foreground">正在读取邮件设置…</p>
      </section>
    );
  }

  return (
    <section className="rounded-lg border bg-card p-4">
      <h2 className="text-sm font-medium">邮件</h2>
      <p className="mt-0.5 font-mono text-xs text-muted-foreground">
        配置 SMTP 服务器后，可在收到留言、回复与友链申请时收到邮件通知。
      </p>

      <div className="mt-4 flex flex-col gap-4">
        <div className="flex items-center justify-between gap-3 rounded-md border px-3 py-2">
          <div>
            <Label htmlFor="smtp-enabled" className="font-normal">
              启用邮件
            </Label>
            <p className="mt-0.5 text-xs text-muted-foreground">
              关闭后不会发送任何邮件，通知开关也不生效。
            </p>
          </div>
          <Switch
            id="smtp-enabled"
            checked={form.enabled}
            onCheckedChange={(checked) => update("enabled", checked)}
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="smtp-host">SMTP 主机</Label>
            <Input
              id="smtp-host"
              value={form.host}
              onChange={(event) => update("host", event.target.value)}
              placeholder="smtp.qq.com"
              className="font-mono text-sm"
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="smtp-port">端口</Label>
            <Input
              id="smtp-port"
              type="number"
              min={1}
              max={65535}
              value={form.port}
              onChange={(event) => update("port", Number(event.target.value))}
              placeholder="465"
              className="font-mono text-sm"
            />
          </div>
        </div>

        <div className="flex items-center justify-between gap-3 rounded-md border px-3 py-2">
          <div>
            <Label htmlFor="smtp-secure" className="font-normal">
              使用 SSL
            </Label>
            <p className="mt-0.5 text-xs text-muted-foreground">
              常见端口：SSL 465，明文（STARTTLS）587。本地 Mailpit 需关闭。
            </p>
          </div>
          <Switch
            id="smtp-secure"
            checked={form.secure}
            onCheckedChange={(checked) => update("secure", checked)}
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="smtp-user">登录账号</Label>
            <Input
              id="smtp-user"
              value={form.user}
              onChange={(event) => update("user", event.target.value)}
              placeholder="无需认证可留空"
              className="font-mono text-sm"
              autoComplete="off"
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="smtp-pass">登录密码</Label>
            <Input
              id="smtp-pass"
              type="password"
              value={form.pass}
              onChange={(event) => update("pass", event.target.value)}
              placeholder="已保存，留空则不修改"
              className="font-mono text-sm"
              autoComplete="off"
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="smtp-from-name">发件人名称</Label>
            <Input
              id="smtp-from-name"
              value={form.fromName}
              onChange={(event) => update("fromName", event.target.value)}
              placeholder="我的博客"
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="smtp-from-email">发件人地址</Label>
            <Input
              id="smtp-from-email"
              value={form.fromEmail}
              onChange={(event) => update("fromEmail", event.target.value)}
              placeholder="blog@example.com"
              className="font-mono text-sm"
            />
          </div>
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="smtp-admin-email">管理员收件邮箱</Label>
          <Input
            id="smtp-admin-email"
            value={form.adminEmail}
            onChange={(event) => update("adminEmail", event.target.value)}
            placeholder="留空则使用站点设置里的邮箱"
            className="font-mono text-sm"
          />
        </div>

        <div className="flex flex-col gap-3 rounded-md border px-3 py-2">
          <p className="text-xs text-muted-foreground">通知</p>

          <div className="flex items-center justify-between gap-3">
            <div>
              <Label htmlFor="smtp-notify-message" className="font-normal">
                新留言通知我
              </Label>
              <p className="mt-0.5 text-xs text-muted-foreground">
                有新的留言或评论时给管理员发邮件，待审核的留言也会通知。
              </p>
            </div>
            <Switch
              id="smtp-notify-message"
              checked={form.notifyAdminOnMessage}
              onCheckedChange={(checked) => update("notifyAdminOnMessage", checked)}
            />
          </div>

          <div className="flex items-center justify-between gap-3">
            <div>
              <Label htmlFor="smtp-notify-reply" className="font-normal">
                回复通知访客
              </Label>
              <p className="mt-0.5 text-xs text-muted-foreground">
                管理员回复后给留言者发邮件，访客留了邮箱才会发送。
              </p>
            </div>
            <Switch
              id="smtp-notify-reply"
              checked={form.notifyVisitorOnReply}
              onCheckedChange={(checked) => update("notifyVisitorOnReply", checked)}
            />
          </div>

          <div className="flex items-center justify-between gap-3">
            <div>
              <Label htmlFor="smtp-notify-link" className="font-normal">
                友链申请通知我
              </Label>
              <p className="mt-0.5 text-xs text-muted-foreground">
                访客提交友链申请后给管理员发邮件。
              </p>
            </div>
            <Switch
              id="smtp-notify-link"
              checked={form.notifyAdminOnLink}
              onCheckedChange={(checked) => update("notifyAdminOnLink", checked)}
            />
          </div>
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="smtp-test-to">测试收件邮箱</Label>
          <Input
            id="smtp-test-to"
            value={testTo}
            onChange={(event) => setTestTo(event.target.value)}
            placeholder="留空则发给管理员收件邮箱"
            className="font-mono text-sm"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <StatusButton
            type="button"
            variant="outline"
            status={testStatus}
            successLabel="已发送"
            onClick={handleTest}
          >
            发送测试邮件
          </StatusButton>
          <StatusButton
            type="button"
            status={saveStatus}
            successLabel="已保存"
            onClick={handleSave}
          >
            保存设置
          </StatusButton>
        </div>

        <p className="font-mono text-xs text-muted-foreground">
          「发送测试邮件」使用表单里当前填写的配置发送，不会保存；「保存设置」才会写入。
          本地可用 docker compose 里的 Mailpit 测试：主机 127.0.0.1、端口 1125、不启用 SSL、无需账号，
          邮件可在 http://127.0.0.1:8225 查看。
        </p>
      </div>
    </section>
  );
}
