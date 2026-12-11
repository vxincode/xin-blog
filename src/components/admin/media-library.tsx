"use client";

import { Info, Loader2, RefreshCw, Search, Trash2, Upload } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/admin/confirm-dialog";
import { EmptyState } from "@/components/admin/empty-state";
import { CopyButton } from "@/components/copy-button";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { adminApi, errorMessage } from "@/lib/admin-api";
import { cn, formatDateTime } from "@/lib/utils";

/** 媒体库里的一条记录，对应 GET /api/v1/admin/media 的 item */
export interface MediaItem {
  id: number;
  /** 存储键，例如 2026-12/mxememhf-93f78645.jpg */
  key: string;
  /** 对外访问地址 */
  url: string;
  /** 上传时的原始文件名 */
  name: string;
  mime: string;
  size: number;
  width: number;
  height: number;
  storage: "local" | "s3";
  /** ISO 时间字符串 */
  createdAt: string;
}

export interface MediaPagination {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}

/** 存储位置筛选 */
export type StorageFilter = "all" | "local" | "s3";

/** 后端只接受这几种图片格式 */
export const MEDIA_ACCEPT = "image/png,image/jpeg,image/webp,image/gif,image/avif";

const PAGE_SIZE = 24;

/** 1.2 MB */
function formatSize(bytes: number): string {
  if (!bytes || bytes <= 0) return "0 B";
  const units = ["B", "KB", "MB", "GB", "TB"];
  const index = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  const value = bytes / 1024 ** index;
  return `${index === 0 ? Math.round(value) : value.toFixed(1)} ${units[index]}`;
}

/** 相对地址（/api/uploads/xxx）转成可以直接分享的绝对地址 */
function absoluteUrl(url: string): string {
  if (!url) return "";
  if (url.startsWith("http://") || url.startsWith("https://")) return url;
  if (typeof window === "undefined") return url;
  return `${window.location.origin}${url.startsWith("/") ? "" : "/"}${url}`;
}

/** 媒体列表：关键字（防抖）、存储位置筛选与分页 */
export function useMediaList({
  pageSize = PAGE_SIZE,
  enabled = true,
}: {
  pageSize?: number;
  /** 关闭时不再请求（选图弹窗未打开时用） */
  enabled?: boolean;
} = {}) {
  const [query, setQuery] = useState("");
  const [keyword, setKeyword] = useState("");
  const [storage, setStorage] = useState<StorageFilter>("all");
  const [page, setPage] = useState(1);
  const [items, setItems] = useState<MediaItem[]>([]);
  const [pagination, setPagination] = useState<MediaPagination>({
    page: 1,
    pageSize,
    total: 0,
    totalPages: 1,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadToken, setReloadToken] = useState(0);

  // 关键字输入做防抖，避免每敲一个字就请求一次
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setKeyword(query.trim());
      setPage(1);
    }, 300);
    return () => window.clearTimeout(timer);
  }, [query]);

  useEffect(() => {
    if (!enabled) {
      setLoading(false);
      return;
    }

    let active = true;
    setLoading(true);
    setError("");

    const search = new URLSearchParams({ page: String(page), pageSize: String(pageSize) });
    if (keyword) search.set("q", keyword);
    if (storage !== "all") search.set("storage", storage);

    adminApi
      .get<{ items: MediaItem[]; pagination: MediaPagination }>(
        `/api/v1/admin/media?${search.toString()}`,
      )
      .then((data) => {
        if (!active) return;
        setItems(data.items ?? []);
        setPagination(data.pagination);
      })
      .catch((err) => {
        if (!active) return;
        setItems([]);
        setError(errorMessage(err, "媒体列表加载失败"));
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [keyword, storage, page, pageSize, reloadToken, enabled]);

  function refresh() {
    setReloadToken((token) => token + 1);
  }

  return {
    items,
    pagination,
    loading,
    error,
    query,
    setQuery,
    storage,
    setStorage,
    page,
    setPage,
    refresh,
  };
}

/** 上传：多选文件与拖拽都走这里 */
export function useMediaUpload(onDone?: () => void) {
  const [uploading, setUploading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  async function uploadFiles(files: File[]) {
    if (files.length === 0) return;
    setUploading(true);
    let done = 0;
    try {
      for (const file of files) {
        await adminApi.upload<MediaItem>(file);
        done += 1;
      }
      toast.success(`已上传 ${done} 个文件`);
      onDone?.();
    } catch (err) {
      if (done > 0) {
        toast.success(`已上传 ${done} 个文件`);
        onDone?.();
      }
      toast.error(errorMessage(err, "上传失败"));
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  return { uploading, inputRef, uploadFiles };
}

/** 拖拽上传区域 */
export function MediaDropZone({
  onFiles,
  className,
  children,
}: {
  onFiles: (files: File[]) => void;
  className?: string;
  children: React.ReactNode;
}) {
  const [dragging, setDragging] = useState(false);
  const depth = useRef(0);

  return (
    <div
      className={cn(
        "rounded-lg border border-dashed transition-colors",
        dragging && "border-primary bg-accent/40",
        className,
      )}
      onDragEnter={(event) => {
        event.preventDefault();
        depth.current += 1;
        setDragging(true);
      }}
      onDragOver={(event) => {
        event.preventDefault();
      }}
      onDragLeave={(event) => {
        event.preventDefault();
        depth.current -= 1;
        if (depth.current <= 0) {
          depth.current = 0;
          setDragging(false);
        }
      }}
      onDrop={(event) => {
        event.preventDefault();
        depth.current = 0;
        setDragging(false);
        onFiles(Array.from(event.dataTransfer.files));
      }}
    >
      {children}
    </div>
  );
}

/** 客户端分页 */
export function MediaPager({
  page,
  totalPages,
  total,
  onChange,
}: {
  page: number;
  totalPages: number;
  total: number;
  onChange: (page: number) => void;
}) {
  if (totalPages <= 1) return null;

  return (
    <div className="flex items-center justify-center gap-3">
      <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => onChange(page - 1)}>
        上一页
      </Button>
      <span className="font-mono text-xs text-muted-foreground">
        第 {page} / {totalPages} 页 · 共 {total} 个
      </span>
      <Button variant="outline" size="sm" disabled={page >= totalPages} onClick={() => onChange(page + 1)}>
        下一页
      </Button>
    </div>
  );
}

/** 文件详情 */
function MediaDetailsDialog({
  item,
  onOpenChange,
}: {
  item: MediaItem | null;
  onOpenChange: (open: boolean) => void;
}) {
  return (
    <Dialog open={item !== null} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl">
        <DialogHeader>
          <DialogTitle>文件详情</DialogTitle>
          <DialogDescription>{item?.name}</DialogDescription>
        </DialogHeader>

        {item ? (
          <div className="flex flex-col gap-4">
            <div className="overflow-hidden rounded-lg border bg-muted">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={item.url}
                alt={item.name}
                className="max-h-72 w-full object-contain"
              />
            </div>

            <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
              <dt className="text-muted-foreground">文件名</dt>
              <dd className="truncate">{item.name}</dd>

              <dt className="text-muted-foreground">存储键</dt>
              <dd className="truncate font-mono text-xs">{item.key}</dd>

              <dt className="text-muted-foreground">访问地址</dt>
              <dd className="truncate font-mono text-xs">{item.url}</dd>

              <dt className="text-muted-foreground">类型</dt>
              <dd>{item.mime || "—"}</dd>

              <dt className="text-muted-foreground">大小</dt>
              <dd>{formatSize(item.size)}</dd>

              <dt className="text-muted-foreground">尺寸</dt>
              <dd>{item.width && item.height ? `${item.width} × ${item.height}` : "—"}</dd>

              <dt className="text-muted-foreground">存储位置</dt>
              <dd>{item.storage === "s3" ? "对象存储" : "本地磁盘"}</dd>

              <dt className="text-muted-foreground">上传时间</dt>
              <dd>{formatDateTime(item.createdAt)}</dd>
            </dl>
          </div>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}

/**
 * 媒体库网格。
 * selectable 时点击缩略图即选中（选图弹窗用），onDelete 存在时才显示删除按钮。
 */
export function MediaGrid({
  items,
  loading = false,
  selectable = false,
  onSelect,
  onDelete,
  emptyText = "没有找到符合条件的文件",
}: {
  items: MediaItem[];
  loading?: boolean;
  selectable?: boolean;
  onSelect?: (item: MediaItem) => void;
  onDelete?: (item: MediaItem) => Promise<void>;
  emptyText?: string;
}) {
  const [detail, setDetail] = useState<MediaItem | null>(null);

  return (
    <>
      {loading ? (
        <div className="flex items-center justify-center gap-2 py-12 text-muted-foreground">
          <Loader2 className="size-4 animate-spin" aria-hidden="true" />
          <span className="font-mono text-xs">加载中…</span>
        </div>
      ) : items.length === 0 ? (
        <EmptyState text={emptyText} />
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {items.map((item) => (
            <div
              key={item.id}
              className="group flex flex-col overflow-hidden rounded-lg border bg-card"
            >
              <div className="relative aspect-square bg-muted">
                {selectable ? (
                  <button
                    type="button"
                    onClick={() => onSelect?.(item)}
                    className="block size-full cursor-pointer outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={item.url}
                      alt={item.name}
                      className="size-full object-cover"
                    />
                  </button>
                ) : (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={item.url} alt={item.name} className="size-full object-cover" />
                )}

                {selectable ? (
                  <span className="pointer-events-none absolute inset-x-0 bottom-0 bg-linear-to-t from-black/70 to-transparent px-2 py-1.5 text-center text-xs font-medium text-white opacity-0 transition-opacity group-hover:opacity-100">
                    点击选中
                  </span>
                ) : null}
              </div>

              <div className="flex flex-1 flex-col gap-1 p-2">
                <p className="truncate text-xs font-medium" title={item.name}>
                  {item.name}
                </p>
                <p className="font-mono text-[11px] text-muted-foreground">
                  {formatSize(item.size)}
                  {item.width && item.height ? ` · ${item.width}×${item.height}` : ""}
                </p>
                <p className="font-mono text-[11px] text-muted-foreground">
                  {formatDateTime(item.createdAt)}
                </p>

                <div className="mt-auto flex items-center justify-between gap-1 pt-1">
                  <Badge variant={item.storage === "s3" ? "solid" : "secondary"}>
                    {item.storage === "s3" ? "对象存储" : "本地磁盘"}
                  </Badge>

                  <div className="flex items-center gap-0.5">
                    <CopyButton
                      text={absoluteUrl(item.url)}
                      variant="ghost"
                      size="icon"
                      aria-label="复制链接"
                      className="size-7"
                      onCopySuccess={() => toast.success("链接已复制")}
                    />
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label="查看详情"
                      className="size-7"
                      onClick={() => setDetail(item)}
                    >
                      <Info aria-hidden="true" />
                    </Button>
                    {onDelete ? (
                      <ConfirmDialog
                        title="删除文件"
                        description={`确定要删除「${item.name}」吗？会同时删除${
                          item.storage === "s3" ? "对象存储" : "本地磁盘"
                        }里的文件，删除后无法恢复。`}
                        onConfirm={() => onDelete(item)}
                        trigger={
                          <Button
                            variant="ghost"
                            size="icon"
                            aria-label="删除文件"
                            className="size-7 text-muted-foreground hover:text-destructive"
                          >
                            <Trash2 aria-hidden="true" />
                          </Button>
                        }
                      />
                    ) : null}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <MediaDetailsDialog item={detail} onOpenChange={(open) => !open && setDetail(null)} />
    </>
  );
}

/** 媒体库页面主体：搜索、筛选、上传、扫描与删除 */
export function MediaLibrary() {
  const list = useMediaList({ pageSize: PAGE_SIZE });
  const { uploading, inputRef, uploadFiles } = useMediaUpload(list.refresh);
  const [syncing, setSyncing] = useState(false);

  async function handleSync() {
    if (syncing) return;
    setSyncing(true);
    try {
      const result = await adminApi.post<{ added: number }>("/api/v1/admin/media/sync");
      if (result.added > 0) {
        toast.success(`新增 ${result.added} 个文件`);
        list.refresh();
      } else {
        toast.success("没有发现新的本地文件");
      }
    } catch (err) {
      toast.error(errorMessage(err, "扫描本地文件失败"));
    } finally {
      setSyncing(false);
    }
  }

  async function handleDelete(item: MediaItem) {
    // 抛错时 ConfirmDialog 会提示错误并保持弹窗打开
    await adminApi.delete(`/api/v1/admin/media/${item.id}`);
    toast.success("文件已删除");
    list.refresh();
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative w-full sm:w-64">
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
          />
          <Input
            value={list.query}
            onChange={(event) => list.setQuery(event.target.value)}
            placeholder="搜索文件名或存储键"
            aria-label="搜索文件名或存储键"
            className="pl-8"
          />
        </div>

        <Select
          value={list.storage}
          onValueChange={(value) => {
            list.setStorage(value as StorageFilter);
            list.setPage(1);
          }}
        >
          <SelectTrigger className="w-full sm:w-40" aria-label="存储位置">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">全部位置</SelectItem>
            <SelectItem value="local">本地磁盘</SelectItem>
            <SelectItem value="s3">对象存储</SelectItem>
          </SelectContent>
        </Select>

        <span className="font-mono text-xs text-muted-foreground">
          共 {list.pagination.total} 个文件
        </span>

        <div className="ml-auto flex items-center gap-2">
          <input
            ref={inputRef}
            type="file"
            accept={MEDIA_ACCEPT}
            multiple
            className="hidden"
            onChange={(event) => void uploadFiles(Array.from(event.target.files ?? []))}
          />
          <Button
            variant="outline"
            onClick={() => inputRef.current?.click()}
            disabled={uploading}
          >
            {uploading ? (
              <Loader2 className="animate-spin" aria-hidden="true" />
            ) : (
              <Upload aria-hidden="true" />
            )}
            上传
          </Button>
          <Button variant="outline" onClick={() => void handleSync()} disabled={syncing}>
            {syncing ? (
              <Loader2 className="animate-spin" aria-hidden="true" />
            ) : (
              <RefreshCw aria-hidden="true" />
            )}
            扫描本地文件
          </Button>
        </div>
      </div>

      {list.error ? <p className="text-sm text-destructive">{list.error}</p> : null}

      <MediaDropZone onFiles={(files) => void uploadFiles(files)} className="p-3">
        <MediaGrid items={list.items} loading={list.loading} onDelete={handleDelete} />
        <p className="mt-3 text-center font-mono text-xs text-muted-foreground">
          把图片拖到这里即可上传（支持多选，单张不超过 5MB）
        </p>
      </MediaDropZone>

      <MediaPager
        page={list.pagination.page}
        totalPages={list.pagination.totalPages}
        total={list.pagination.total}
        onChange={list.setPage}
      />
    </div>
  );
}
