"use client";

import { Download, Plus, RefreshCw, Trash2, Upload } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/admin/confirm-dialog";
import { EmptyState } from "@/components/admin/empty-state";
import { formatBytes } from "@/components/admin/ops-status";
import { Panel, PanelHeader } from "@/components/admin/panel";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { adminApi, errorMessage } from "@/lib/admin-api";
import { formatDateTime } from "@/lib/utils";

interface BackupFile {
  name: string;
  size: number;
  createdAt: string;
}

const RESTORE_DESCRIPTION =
  "将用这份备份覆盖当前所有业务数据（不含日志），当前数据会被清空。此操作不可撤销。";

/** 数据备份与恢复 */
export function OpsBackups() {
  const [items, setItems] = useState<BackupFile[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [pendingSnapshot, setPendingSnapshot] = useState<{ name: string; snapshot: unknown } | null>(
    null,
  );
  const fileInputRef = useRef<HTMLInputElement>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await adminApi.get<{ items: BackupFile[] }>("/api/v1/admin/ops/backups");
      setItems(data.items ?? []);
    } catch (err) {
      toast.error(errorMessage(err, "读取备份列表失败"));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function handleCreate() {
    if (creating) return;
    setCreating(true);
    try {
      const result = await adminApi.post<{ name: string }>("/api/v1/admin/ops/backups");
      toast.success(`已创建备份 ${result.name}`);
      await load();
    } catch (err) {
      toast.error(errorMessage(err, "创建备份失败"));
    } finally {
      setCreating(false);
    }
  }

  async function handleDownload(name: string) {
    try {
      const response = await fetch(`/api/v1/admin/ops/backups/${encodeURIComponent(name)}`, {
        credentials: "same-origin",
      });
      if (!response.ok) {
        let message = `下载失败（${response.status}）`;
        try {
          const payload = (await response.json()) as { message?: string };
          if (payload?.message) message = payload.message;
        } catch {
          // 忽略，保留默认提示
        }
        throw new Error(message);
      }
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = name;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
      toast.success("备份已下载");
    } catch (err) {
      toast.error(errorMessage(err, "下载备份失败"));
    }
  }

  async function handleFile(file: File | undefined) {
    if (!file) return;
    try {
      const text = await file.text();
      const snapshot = JSON.parse(text) as unknown;
      setPendingSnapshot({ name: file.name, snapshot });
    } catch {
      toast.error("备份文件不是合法的 JSON");
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  return (
    <Panel>
      <PanelHeader
        title="数据备份"
        description="备份含密码哈希等敏感信息，只在后台提供下载"
        action={
          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              className="hidden"
              onChange={(event) => void handleFile(event.target.files?.[0])}
            />
            <Button
              variant="outline"
              size="sm"
              onClick={() => fileInputRef.current?.click()}
              disabled={pendingSnapshot !== null}
            >
              <Upload aria-hidden="true" />
              上传快照
            </Button>
            <Button size="sm" onClick={() => void handleCreate()} disabled={creating}>
              <Plus aria-hidden="true" />
              {creating ? "创建中…" : "创建备份"}
            </Button>
          </div>
        }
      />

      {pendingSnapshot ? (
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-accent-muted px-4 py-2">
          <p className="font-mono text-xs text-muted-foreground">
            已选择 {pendingSnapshot.name}，确认后才会覆盖当前数据。
          </p>
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="sm" onClick={() => setPendingSnapshot(null)}>
              取消
            </Button>
            <ConfirmDialog
              title="从文件恢复"
              description={RESTORE_DESCRIPTION}
              confirmText="确认恢复"
              trigger={<Button size="sm">恢复这份快照</Button>}
              onConfirm={async () => {
                await adminApi.post("/api/v1/admin/ops/backups/restore", {
                  snapshot: pendingSnapshot.snapshot,
                });
                toast.success("数据已恢复");
                setPendingSnapshot(null);
                await load();
              }}
            />
          </div>
        </div>
      ) : null}

      {items.length === 0 ? (
        <EmptyState text={loading ? "正在读取备份…" : "还没有备份"} />
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>文件名</TableHead>
              <TableHead className="text-right">大小</TableHead>
              <TableHead className="text-right">创建时间</TableHead>
              <TableHead className="text-right">操作</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {items.map((file) => (
              <TableRow key={file.name}>
                <TableCell className="font-mono text-xs">{file.name}</TableCell>
                <TableCell className="text-right font-mono text-xs tabular-nums">
                  {formatBytes(file.size)}
                </TableCell>
                <TableCell className="text-right font-mono text-xs text-muted-foreground">
                  {formatDateTime(file.createdAt)}
                </TableCell>
                <TableCell>
                  <div className="flex items-center justify-end gap-1 whitespace-nowrap">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => void handleDownload(file.name)}
                    >
                      <Download aria-hidden="true" />
                      下载
                    </Button>
                    <ConfirmDialog
                      title="恢复备份"
                      description={`${RESTORE_DESCRIPTION}\n\n备份文件：${file.name}`}
                      confirmText="确认恢复"
                      trigger={<Button variant="ghost" size="sm">恢复</Button>}
                      onConfirm={async () => {
                        await adminApi.post("/api/v1/admin/ops/backups/restore", { name: file.name });
                        toast.success("数据已恢复");
                        await load();
                      }}
                    />
                    <ConfirmDialog
                      title="删除备份"
                      description={`确定要删除备份「${file.name}」吗？`}
                      onConfirm={async () => {
                        await adminApi.delete(
                          `/api/v1/admin/ops/backups/${encodeURIComponent(file.name)}`,
                        );
                        toast.success("备份已删除");
                        await load();
                      }}
                    />
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}

      <div className="flex items-center justify-end border-t border-line px-4 py-2">
        <Button variant="ghost" size="sm" onClick={() => void load()} disabled={loading}>
          <RefreshCw aria-hidden="true" />
          刷新
        </Button>
      </div>
    </Panel>
  );
}
