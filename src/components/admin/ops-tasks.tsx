"use client";

import { DatabaseBackup, Eraser, Trash2 } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { Panel, PanelHeader } from "@/components/admin/panel";
import { Button } from "@/components/ui/button";
import { adminApi, errorMessage } from "@/lib/admin-api";
import { formatDateTime } from "@/lib/utils";

type OpsTask = "backup" | "cleanup-logs" | "prune-backups";

const TASKS: Array<{ task: OpsTask; label: string; icon: React.ReactNode; hint: string }> = [
  {
    task: "backup",
    label: "立即备份",
    icon: <DatabaseBackup aria-hidden="true" />,
    hint: "把所有表（不含日志）导出成 JSON 快照。",
  },
  {
    task: "cleanup-logs",
    label: "立即清理日志",
    icon: <Eraser aria-hidden="true" />,
    hint: "删除超过保留天数的日志。",
  },
  {
    task: "prune-backups",
    label: "立即清理旧备份",
    icon: <Trash2 aria-hidden="true" />,
    hint: "只保留最近若干份备份。",
  },
];

/** 定时任务：手动触发 + 下次自动备份时间 */
export function OpsTasks() {
  const [nextRunAt, setNextRunAt] = useState<string | null>(null);
  const [autoBackup, setAutoBackup] = useState(false);
  const [backupTime, setBackupTime] = useState("");
  const [pending, setPending] = useState<OpsTask | null>(null);
  const [result, setResult] = useState("");

  const loadSettings = useCallback(async () => {
    try {
      const data = await adminApi.get<{
        autoBackup: boolean;
        backupTime: string;
        nextRunAt: string | null;
      }>("/api/v1/admin/ops/settings");
      setNextRunAt(data.nextRunAt);
      setAutoBackup(data.autoBackup);
      setBackupTime(data.backupTime);
    } catch {
      // 读不到就只显示手动按钮
    }
  }, []);

  useEffect(() => {
    void loadSettings();
  }, [loadSettings]);

  async function runTask(task: OpsTask) {
    if (pending) return;
    setPending(task);
    try {
      const data = await adminApi.post<{ message: string; nextRunAt: string | null }>(
        "/api/v1/admin/ops/tasks/run",
        { task },
      );
      setResult(data.message);
      setNextRunAt(data.nextRunAt);
      toast.success(data.message);
    } catch (err) {
      toast.error(errorMessage(err, "任务执行失败"));
    } finally {
      setPending(null);
    }
  }

  return (
    <Panel>
      <PanelHeader title="定时任务" description="自动备份与清理" />

      <div className="flex flex-col gap-3 p-4">
        <div className="rounded-md border px-3 py-2">
          <p className="text-xs text-muted-foreground">下次自动备份</p>
          <p className="mt-0.5 font-mono text-sm">
            {autoBackup && nextRunAt ? formatDateTime(nextRunAt) : "未开启自动备份"}
          </p>
          {autoBackup ? (
            <p className="mt-0.5 font-mono text-xs text-muted-foreground">
              每天 {backupTime} 自动备份一次（服务器时区）。
            </p>
          ) : (
            <p className="mt-0.5 font-mono text-xs text-muted-foreground">
              可在「设置 → 运维」里开启。
            </p>
          )}
        </div>

        <div className="flex flex-col gap-2">
          {TASKS.map((item) => (
            <div key={item.task} className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-sm">{item.label}</p>
                <p className="mt-0.5 font-mono text-xs text-muted-foreground">{item.hint}</p>
              </div>
              <Button
                variant="outline"
                size="sm"
                className="shrink-0"
                disabled={pending !== null}
                onClick={() => void runTask(item.task)}
              >
                {item.icon}
                {pending === item.task ? "执行中…" : "执行"}
              </Button>
            </div>
          ))}
        </div>

        {result ? <p className="font-mono text-xs text-muted-foreground">{result}</p> : null}
      </div>
    </Panel>
  );
}
