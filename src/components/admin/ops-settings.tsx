"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { StatusButton } from "@/components/status-button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { adminApi, errorMessage } from "@/lib/admin-api";

interface OpsSettingsData {
  autoBackup: boolean;
  backupTime: string;
  backupKeep: number;
  cleanupEnabled: boolean;
  logsKeepDays: number;
}

type ButtonStatus = "idle" | "loading" | "success";

const SETTINGS_URL = "/api/v1/admin/ops/settings";

/** 「设置 → 运维」标签页：自动备份、备份保留份数与日志保留天数 */
export function OpsSettings() {
  const [form, setForm] = useState<OpsSettingsData | null>(null);
  const [saveStatus, setSaveStatus] = useState<ButtonStatus>("idle");

  useEffect(() => {
    let active = true;
    adminApi
      .get<OpsSettingsData>(SETTINGS_URL)
      .then((data) => {
        if (!active) return;
        setForm({
          autoBackup: data.autoBackup,
          backupTime: data.backupTime,
          backupKeep: data.backupKeep,
          cleanupEnabled: data.cleanupEnabled,
          logsKeepDays: data.logsKeepDays,
        });
      })
      .catch((err) => {
        toast.error(errorMessage(err, "读取运维设置失败"));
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

  function update<K extends keyof OpsSettingsData>(key: K, value: OpsSettingsData[K]) {
    setForm((current) => (current ? { ...current, [key]: value } : current));
  }

  async function handleSave() {
    if (!form) return;
    setSaveStatus("loading");
    try {
      const saved = await adminApi.put<OpsSettingsData>(SETTINGS_URL, {
        autoBackup: form.autoBackup,
        backupTime: form.backupTime.trim(),
        backupKeep: Number(form.backupKeep),
        cleanupEnabled: form.cleanupEnabled,
        logsKeepDays: Number(form.logsKeepDays),
      });
      setForm({
        autoBackup: saved.autoBackup,
        backupTime: saved.backupTime,
        backupKeep: saved.backupKeep,
        cleanupEnabled: saved.cleanupEnabled,
        logsKeepDays: saved.logsKeepDays,
      });
      toast.success("运维设置已保存");
      setSaveStatus("success");
    } catch (err) {
      toast.error(errorMessage(err, "保存失败"));
      setSaveStatus("idle");
    }
  }

  if (!form) {
    return (
      <section className="rounded-lg border bg-card p-4">
        <h2 className="text-sm font-medium">运维</h2>
        <p className="mt-0.5 font-mono text-xs text-muted-foreground">正在读取运维设置…</p>
      </section>
    );
  }

  return (
    <section className="rounded-lg border bg-card p-4">
      <h2 className="text-sm font-medium">运维</h2>
      <p className="mt-0.5 font-mono text-xs text-muted-foreground">
        自动备份与定时清理的参数。定时任务在服务进程内运行，重启服务后会重新计时。
      </p>

      <div className="mt-4 flex flex-col gap-4">
        <div className="flex items-center justify-between gap-3 rounded-md border px-3 py-2">
          <div>
            <Label htmlFor="ops-auto-backup" className="font-normal">
              自动备份
            </Label>
            <p className="mt-0.5 text-xs text-muted-foreground">
              每天在指定时间把业务数据导出成 JSON 快照，同一天只会备份一次。
            </p>
          </div>
          <Switch
            id="ops-auto-backup"
            checked={form.autoBackup}
            onCheckedChange={(checked) => update("autoBackup", checked)}
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="ops-backup-time">每天备份时间</Label>
            <Input
              id="ops-backup-time"
              type="time"
              value={form.backupTime}
              onChange={(event) => update("backupTime", event.target.value)}
              className="font-mono text-sm"
            />
            <p className="font-mono text-xs text-muted-foreground">
              按站点时区（SITE_TIMEZONE，默认 Asia/Shanghai），24 小时制。
            </p>
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="ops-backup-keep">保留备份份数</Label>
            <Input
              id="ops-backup-keep"
              type="number"
              min={1}
              max={365}
              value={form.backupKeep}
              onChange={(event) => update("backupKeep", Number(event.target.value))}
              className="font-mono text-sm"
            />
            <p className="font-mono text-xs text-muted-foreground">超出份数的旧备份会被自动删除。</p>
          </div>
        </div>

        <div className="flex items-center justify-between gap-3 rounded-md border px-3 py-2">
          <div>
            <Label htmlFor="ops-cleanup-enabled" className="font-normal">
              自动清理
            </Label>
            <p className="mt-0.5 text-xs text-muted-foreground">
              定期删除超出保留份数的旧备份，以及超过保留天数的旧日志。
            </p>
          </div>
          <Switch
            id="ops-cleanup-enabled"
            checked={form.cleanupEnabled}
            onCheckedChange={(checked) => update("cleanupEnabled", checked)}
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="ops-logs-keep">日志保留天数</Label>
          <Input
            id="ops-logs-keep"
            type="number"
            min={1}
            max={3650}
            value={form.logsKeepDays}
            onChange={(event) => update("logsKeepDays", Number(event.target.value))}
            className="font-mono text-sm"
          />
          <p className="font-mono text-xs text-muted-foreground">
            超过天数的日志会被删除，日志表本身不参与备份。
          </p>
        </div>

        <div>
          <StatusButton
            type="button"
            status={saveStatus}
            successLabel="已保存"
            onClick={handleSave}
          >
            保存设置
          </StatusButton>
        </div>
      </div>
    </section>
  );
}
