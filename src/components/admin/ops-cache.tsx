"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Panel, PanelHeader } from "@/components/admin/panel";
import { StatusButton } from "@/components/status-button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { adminApi, errorMessage } from "@/lib/admin-api";

type ButtonStatus = "idle" | "loading" | "success";

const SCOPES = [
  {
    value: "site",
    label: "站点缓存（cache:*）",
    hint: "文章列表、分类、站点资料等业务缓存，清理后会自动重新生成。",
  },
  {
    value: "dedupe",
    label: "去重与限流",
    hint: "view:*、login:*、message:*、link:*、ai:* 与限流用的 rl:*。",
  },
  {
    value: "all",
    label: "全部缓存（保留登录会话）",
    hint: "清空除 session:* 外的所有键，不会把任何人踢下线。",
  },
];

/** 缓存清理 */
export function OpsCache() {
  const [scope, setScope] = useState("site");
  const [status, setStatus] = useState<ButtonStatus>("idle");
  const [result, setResult] = useState("");

  useEffect(() => {
    if (status !== "success") return;
    const timer = window.setTimeout(() => setStatus("idle"), 1500);
    return () => window.clearTimeout(timer);
  }, [status]);

  const current = SCOPES.find((item) => item.value === scope) ?? SCOPES[0];

  async function handleClear() {
    setStatus("loading");
    try {
      const data = await adminApi.post<{ deleted: number; scanned: number }>(
        "/api/v1/admin/ops/cache",
        { scope },
      );
      setResult(`已清理 ${data.deleted} 个键（扫描 ${data.scanned} 个）`);
      setStatus("success");
      toast.success("缓存已清理");
    } catch (err) {
      toast.error(errorMessage(err, "清理缓存失败"));
      setStatus("idle");
    }
  }

  return (
    <Panel>
      <PanelHeader title="缓存清理" description="按范围清理 Redis 键" />

      <div className="flex flex-col gap-3 p-4">
        <div className="flex flex-col gap-1.5">
          <Select value={scope} onValueChange={setScope}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {SCOPES.map((item) => (
                <SelectItem key={item.value} value={item.value}>
                  {item.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <p className="font-mono text-xs text-muted-foreground">{current.hint}</p>
        </div>

        <StatusButton
          type="button"
          variant="outline"
          status={status}
          successLabel="已清理"
          onClick={handleClear}
          className="w-fit"
        >
          清理缓存
        </StatusButton>

        {result ? <p className="font-mono text-xs text-muted-foreground">{result}</p> : null}
      </div>
    </Panel>
  );
}
