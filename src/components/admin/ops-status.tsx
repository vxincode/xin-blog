"use client";

import { RefreshCw } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { Panel, PanelHeader } from "@/components/admin/panel";
import { Button } from "@/components/ui/button";
import { adminApi, errorMessage } from "@/lib/admin-api";
import { formatDateTime } from "@/lib/utils";

export interface StatusCheck {
  ok: boolean;
  detail: string;
}

export interface SystemStatus {
  checkedAt: string;
  app: StatusCheck & {
    version: string;
    node: string;
    platform: string;
    uptimeSeconds: number;
    memory: { rss: number; heapUsed: number; heapTotal: number };
  };
  database: StatusCheck & {
    latencyMs: number;
    sizeBytes: number;
    tables: Record<string, number>;
  };
  redis: StatusCheck & { latencyMs: number; keys: number; memoryBytes: number };
  storage: StatusCheck & {
    driver: string;
    local: { files: number; bytes: number };
    media: { count: number; bytes: number };
    objectStorage: { ok: boolean; message: string };
  };
  logs: StatusCheck & { count: number };
  backups: StatusCheck & { count: number; bytes: number };
}

/** 1024 → 1.0 KB */
export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 B";
  const units = ["B", "KB", "MB", "GB", "TB"];
  const index = Math.min(units.length - 1, Math.floor(Math.log(bytes) / Math.log(1024)));
  const value = bytes / 1024 ** index;
  return `${value >= 10 || index === 0 ? Math.round(value) : value.toFixed(1)} ${units[index]}`;
}

/** 秒 → 3 天 4 小时 */
export function formatDuration(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return "—";
  const days = Math.floor(seconds / 86400);
  const hours = Math.floor((seconds % 86400) / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  if (days > 0) return `${days} 天 ${hours} 小时`;
  if (hours > 0) return `${hours} 小时 ${minutes} 分钟`;
  return `${minutes} 分钟`;
}

function Row({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3 py-1">
      <span className="text-xs text-muted-foreground">{label}</span>
      <span className="font-mono text-xs tabular-nums">{value}</span>
    </div>
  );
}

function Card({
  title,
  check,
  children,
}: {
  title: string;
  check: StatusCheck;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-lg border bg-card p-4">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-sm font-medium">{title}</h3>
        <span
          className={`font-mono text-xs ${check.ok ? "text-emerald-600 dark:text-emerald-400" : "text-destructive"}`}
        >
          {check.ok ? "正常" : "异常"}
        </span>
      </div>
      <p className="mt-1 font-mono text-xs text-muted-foreground">{check.detail}</p>
      <div className="mt-2 divide-y divide-line">{children}</div>
    </section>
  );
}

/** 系统状态：应用、数据库、Redis、存储、日志与备份 */
export function OpsStatus() {
  const [status, setStatus] = useState<SystemStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setStatus(await adminApi.get<SystemStatus>("/api/v1/admin/ops/status"));
      setError("");
    } catch (err) {
      setError(errorMessage(err, "获取系统状态失败"));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  if (loading && !status) {
    return (
      <Panel>
        <PanelHeader title="系统状态" description="正在检查…" />
      </Panel>
    );
  }

  if (!status) {
    return (
      <Panel>
        <PanelHeader title="系统状态" description="读取失败" />
        <div className="flex items-center gap-3 p-4">
          <p className="font-mono text-xs text-destructive">{error}</p>
          <Button variant="outline" size="sm" onClick={() => void load()}>
            <RefreshCw aria-hidden="true" />
            重试
          </Button>
        </div>
      </Panel>
    );
  }

  return (
    <Panel>
      <PanelHeader
        title="系统状态"
        description={`检查于 ${formatDateTime(status.checkedAt)}`}
        action={
          <Button variant="outline" size="sm" onClick={() => void load()} disabled={loading}>
            <RefreshCw aria-hidden="true" />
            刷新
          </Button>
        }
      />

      <div className="grid gap-3 p-4 md:grid-cols-2 xl:grid-cols-3">
        <Card title="应用" check={status.app}>
          <Row label="版本" value={status.app.version} />
          <Row label="Node" value={status.app.node} />
          <Row label="平台" value={status.app.platform} />
          <Row label="运行时长" value={formatDuration(status.app.uptimeSeconds)} />
          <Row label="内存 RSS" value={formatBytes(status.app.memory.rss)} />
          <Row label="堆内存" value={`${formatBytes(status.app.memory.heapUsed)} / ${formatBytes(status.app.memory.heapTotal)}`} />
        </Card>

        <Card title="数据库" check={status.database}>
          <Row label="延迟" value={`${status.database.latencyMs} ms`} />
          <Row label="库大小" value={formatBytes(status.database.sizeBytes)} />
          {Object.entries(status.database.tables).map(([table, count]) => (
            <Row key={table} label={table} value={count} />
          ))}
        </Card>

        <Card title="Redis" check={status.redis}>
          <Row label="延迟" value={`${status.redis.latencyMs} ms`} />
          <Row label="键数量" value={status.redis.keys} />
          <Row label="内存占用" value={formatBytes(status.redis.memoryBytes)} />
        </Card>

        <Card title="存储" check={status.storage}>
          <Row label="当前驱动" value={status.storage.driver === "s3" ? "对象存储" : "本地磁盘"} />
          <Row label="上传目录" value={`${status.storage.local.files} 个文件`} />
          <Row label="上传目录体积" value={formatBytes(status.storage.local.bytes)} />
          <Row label="媒体库" value={`${status.storage.media.count} 个文件`} />
          <Row label="媒体库体积" value={formatBytes(status.storage.media.bytes)} />
          <Row label="连通性" value={status.storage.objectStorage.message} />
        </Card>

        <Card title="日志" check={status.logs}>
          <Row label="日志条数" value={status.logs.count} />
        </Card>

        <Card title="备份" check={status.backups}>
          <Row label="备份份数" value={status.backups.count} />
          <Row label="占用空间" value={formatBytes(status.backups.bytes)} />
        </Card>
      </div>
    </Panel>
  );
}
