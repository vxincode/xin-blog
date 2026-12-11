"use client";

import { ChevronDown, ChevronRight, Search } from "lucide-react";
import { Fragment, useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/admin/confirm-dialog";
import { EmptyState } from "@/components/admin/empty-state";
import { Panel, PanelHeader } from "@/components/admin/panel";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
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

interface LogItem {
  id: number;
  level: "info" | "warn" | "error";
  category: string;
  message: string;
  detail: Record<string, unknown>;
  createdAt: string;
}

const CATEGORIES = ["ops", "backup", "mail", "storage", "access"];
const LEVELS = ["info", "warn", "error"];
const PAGE_SIZE = 20;

const CLEAN_OPTIONS = [
  { value: "all", label: "清空全部日志" },
  { value: "7", label: "删除 7 天前的日志" },
  { value: "30", label: "删除 30 天前的日志" },
  { value: "90", label: "删除 90 天前的日志" },
];

function levelClass(level: string): string {
  if (level === "error") return "text-destructive";
  if (level === "warn") return "text-amber-600 dark:text-amber-400";
  return "text-muted-foreground";
}

/** 日志查看 */
export function OpsLogs() {
  const [items, setItems] = useState<LogItem[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [category, setCategory] = useState("all");
  const [level, setLevel] = useState("all");
  const [keyword, setKeyword] = useState("");
  const [query, setQuery] = useState("");
  const [expanded, setExpanded] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [cleanScope, setCleanScope] = useState("all");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page: String(page), pageSize: String(PAGE_SIZE) });
      if (category !== "all") params.set("category", category);
      if (level !== "all") params.set("level", level);
      if (query.trim()) params.set("q", query.trim());
      const data = await adminApi.get<{
        items: LogItem[];
        pagination: { total: number; totalPages: number };
      }>(`/api/v1/admin/ops/logs?${params.toString()}`);
      setItems(data.items ?? []);
      setTotal(data.pagination?.total ?? 0);
    } catch (err) {
      toast.error(errorMessage(err, "读取日志失败"));
    } finally {
      setLoading(false);
    }
  }, [page, category, level, query]);

  useEffect(() => {
    void load();
  }, [load]);

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  async function handleClear() {
    const suffix = cleanScope === "all" ? "" : `?days=${cleanScope}`;
    const result = await adminApi.delete<{ deleted: number }>(`/api/v1/admin/ops/logs${suffix}`);
    toast.success(`已清理 ${result.deleted} 条日志`);
    setPage(1);
    await load();
  }

  return (
    <Panel>
      <PanelHeader
        title="运行日志"
        description={`共 ${total} 条`}
        action={
          <div className="flex flex-wrap items-center gap-2">
            <Select value={cleanScope} onValueChange={setCleanScope}>
              <SelectTrigger className="w-44">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {CLEAN_OPTIONS.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <ConfirmDialog
              title="清理日志"
              description="日志删除后无法恢复，确定继续吗？"
              confirmText="确认清理"
              trigger={<Button variant="outline" size="sm">清理日志</Button>}
              onConfirm={handleClear}
            />
          </div>
        }
      />

      <div className="flex flex-wrap items-center gap-2 border-b border-line px-4 py-3">
        <Select
          value={category}
          onValueChange={(value) => {
            setPage(1);
            setCategory(value);
          }}
        >
          <SelectTrigger className="w-32">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">全部分类</SelectItem>
            {CATEGORIES.map((item) => (
              <SelectItem key={item} value={item}>
                {item}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select
          value={level}
          onValueChange={(value) => {
            setPage(1);
            setLevel(value);
          }}
        >
          <SelectTrigger className="w-32">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">全部级别</SelectItem>
            {LEVELS.map((item) => (
              <SelectItem key={item} value={item}>
                {item}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <form
          className="flex items-center gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            setPage(1);
            setQuery(keyword);
          }}
        >
          <Input
            value={keyword}
            onChange={(event) => setKeyword(event.target.value)}
            placeholder="搜索消息或详情"
            className="h-9 w-48"
          />
          <Button type="submit" variant="outline" size="sm">
            <Search aria-hidden="true" />
            搜索
          </Button>
        </form>
      </div>

      {items.length === 0 ? (
        <EmptyState text={loading ? "正在读取日志…" : "没有符合条件的日志"} />
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>时间</TableHead>
              <TableHead>级别</TableHead>
              <TableHead>分类</TableHead>
              <TableHead>消息</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {items.map((item) => {
              const open = expanded === item.id;
              return (
                <Fragment key={item.id}>
                  <TableRow>
                    <TableCell className="whitespace-nowrap font-mono text-xs text-muted-foreground">
                      {formatDateTime(item.createdAt)}
                    </TableCell>
                    <TableCell>
                      <span className={`font-mono text-xs ${levelClass(item.level)}`}>
                        {item.level}
                      </span>
                    </TableCell>
                    <TableCell className="font-mono text-xs">{item.category}</TableCell>
                    <TableCell>
                      <button
                        type="button"
                        className="flex w-full items-center gap-1 text-left text-sm hover:text-foreground"
                        onClick={() => setExpanded(open ? null : item.id)}
                        aria-expanded={open}
                      >
                        {open ? (
                          <ChevronDown aria-hidden="true" className="size-3.5 shrink-0" />
                        ) : (
                          <ChevronRight aria-hidden="true" className="size-3.5 shrink-0" />
                        )}
                        <span className="truncate">{item.message}</span>
                      </button>
                    </TableCell>
                  </TableRow>
                  {open ? (
                    <TableRow>
                      <TableCell colSpan={4} className="bg-accent-muted">
                        <pre className="overflow-x-auto font-mono text-xs whitespace-pre-wrap">
                          {JSON.stringify(item.detail ?? {}, null, 2)}
                        </pre>
                      </TableCell>
                    </TableRow>
                  ) : null}
                </Fragment>
              );
            })}
          </TableBody>
        </Table>
      )}

      <div className="flex items-center justify-between border-t border-line px-4 py-2">
        <p className="font-mono text-xs text-muted-foreground">
          第 {page} / {totalPages} 页
        </p>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            disabled={page <= 1}
            onClick={() => setPage((current) => Math.max(1, current - 1))}
          >
            上一页
          </Button>
          <Button
            variant="outline"
            size="sm"
            disabled={page >= totalPages}
            onClick={() => setPage((current) => Math.min(totalPages, current + 1))}
          >
            下一页
          </Button>
        </div>
      </div>
    </Panel>
  );
}
