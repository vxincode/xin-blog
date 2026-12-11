"use client";

import { Eye, EyeOff, Loader2, Plug } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { StatusButton, type ButtonStatus } from "@/components/status-button";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { adminApi, errorMessage } from "@/lib/admin-api";
import { cn } from "@/lib/utils";

interface StorageForm {
  driver: "local" | "s3";
  endpoint: string;
  region: string;
  bucket: string;
  accessKey: string;
  secretKey: string;
  publicUrl: string;
  pathStyle: boolean;
  autoCreateBucket: boolean;
}

const EMPTY_FORM: StorageForm = {
  driver: "local",
  endpoint: "",
  region: "",
  bucket: "",
  accessKey: "",
  secretKey: "",
  publicUrl: "",
  pathStyle: true,
  autoCreateBucket: true,
};

/**
 * docker compose 里 MinIO 暴露到宿主机的端口，来源是 .env 的
 * MINIO_API_PORT / MINIO_CONSOLE_PORT（compose 里默认 9000 / 9001）。
 * 这两个变量没有 NEXT_PUBLIC_ 前缀，浏览器读不到服务端进程的环境变量，
 * 所以只有把它们暴露成 NEXT_PUBLIC_MINIO_API_PORT / NEXT_PUBLIC_MINIO_CONSOLE_PORT
 * 之后，后台才会显示自定义端口，否则显示 compose 的默认端口。
 */
// 注意：必须写成静态属性访问，Next 才会把它内联进浏览器包；process.env[key] 这种动态写法读不到
const MINIO_API_PORT = process.env.NEXT_PUBLIC_MINIO_API_PORT?.trim() || "9000";
const MINIO_CONSOLE_PORT = process.env.NEXT_PUBLIC_MINIO_CONSOLE_PORT?.trim() || "9001";

/** 「设置 → 对象存储」标签页：本地磁盘 / MinIO（S3 兼容）切换与连接测试 */
export function StorageSettings() {
  const [form, setForm] = useState<StorageForm>(EMPTY_FORM);
  const [loading, setLoading] = useState(true);
  const [testing, setTesting] = useState(false);
  const [saveStatus, setSaveStatus] = useState<ButtonStatus>("idle");
  const [showSecret, setShowSecret] = useState(false);
  const [testResult, setTestResult] = useState<{ ok: boolean; message: string } | null>(null);

  useEffect(() => {
    let active = true;
    adminApi
      .get<StorageForm>("/api/v1/admin/storage")
      .then((data) => {
        if (active) setForm({ ...EMPTY_FORM, ...data });
      })
      .catch((err) => {
        if (active) toast.error(errorMessage(err, "读取对象存储设置失败"));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  function update<K extends keyof StorageForm>(key: K, value: StorageForm[K]) {
    setForm((current) => ({ ...current, [key]: value }));
    setTestResult(null);
  }

  async function handleTest() {
    if (testing) return;
    setTesting(true);
    setTestResult(null);
    try {
      const result = await adminApi.post<{ ok: boolean; message: string }>(
        "/api/v1/admin/storage/test",
        { settings: form },
      );
      setTestResult(result);
    } catch (err) {
      setTestResult({ ok: false, message: errorMessage(err, "测试连接失败") });
    } finally {
      setTesting(false);
    }
  }

  async function handleSave() {
    setSaveStatus("loading");
    try {
      const saved = await adminApi.put<StorageForm>("/api/v1/admin/storage", form);
      setForm({ ...EMPTY_FORM, ...saved });
      toast.success("对象存储设置已保存");
      setSaveStatus("success");
      window.setTimeout(() => setSaveStatus("idle"), 1500);
    } catch (err) {
      toast.error(errorMessage(err, "保存失败"));
      setSaveStatus("idle");
    }
  }

  return (
    <section className="rounded-lg border bg-card p-4">
      <h2 className="text-sm font-medium">对象存储</h2>
      <p className="mt-0.5 font-mono text-xs text-muted-foreground">
        上传的图片存在哪里：本地磁盘，或 MinIO / S3 兼容的对象存储。
      </p>

      {loading ? (
        <div className="mt-4 flex items-center gap-2 text-muted-foreground">
          <Loader2 className="size-4 animate-spin" aria-hidden="true" />
          <span className="font-mono text-xs">加载中…</span>
        </div>
      ) : (
        <div className="mt-4 flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="storage-driver">存储驱动</Label>
            <Select
              value={form.driver}
              onValueChange={(value) => update("driver", value as StorageForm["driver"])}
            >
              <SelectTrigger id="storage-driver" className="w-full sm:w-72">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="local">本地磁盘</SelectItem>
                <SelectItem value="s3">对象存储（MinIO、S3 兼容）</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {form.driver === "s3" ? (
            <>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="storage-endpoint">Endpoint</Label>
                  <Input
                    id="storage-endpoint"
                    value={form.endpoint}
                    onChange={(event) => update("endpoint", event.target.value)}
                    placeholder="http://minio:9000"
                    className="font-mono text-sm"
                  />
                  <p className="font-mono text-xs text-muted-foreground">
                    S3 兼容服务地址，需要以 http:// 或 https:// 开头。
                  </p>
                </div>

                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="storage-region">Region</Label>
                  <Input
                    id="storage-region"
                    value={form.region}
                    onChange={(event) => update("region", event.target.value)}
                    placeholder="us-east-1"
                    className="font-mono text-sm"
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="storage-bucket">存储桶</Label>
                  <Input
                    id="storage-bucket"
                    value={form.bucket}
                    onChange={(event) => update("bucket", event.target.value)}
                    placeholder="blog"
                    className="font-mono text-sm"
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="storage-access-key">Access Key</Label>
                  <Input
                    id="storage-access-key"
                    value={form.accessKey}
                    onChange={(event) => update("accessKey", event.target.value)}
                    placeholder="minioadmin"
                    className="font-mono text-sm"
                    autoComplete="off"
                  />
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <Label htmlFor="storage-secret-key">Secret Key</Label>
                <div className="flex gap-2">
                  <Input
                    id="storage-secret-key"
                    type={showSecret ? "text" : "password"}
                    value={form.secretKey}
                    onChange={(event) => update("secretKey", event.target.value)}
                    placeholder="已保存，留空则不修改"
                    className="font-mono text-sm"
                    autoComplete="off"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    aria-label={showSecret ? "隐藏 Secret Key" : "显示 Secret Key"}
                    onClick={() => setShowSecret((current) => !current)}
                  >
                    {showSecret ? (
                      <EyeOff aria-hidden="true" />
                    ) : (
                      <Eye aria-hidden="true" />
                    )}
                  </Button>
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <Label htmlFor="storage-public-url">对外访问地址</Label>
                <Input
                  id="storage-public-url"
                  value={form.publicUrl}
                  onChange={(event) => update("publicUrl", event.target.value)}
                  placeholder="https://cdn.example.com"
                  className="font-mono text-sm"
                />
                <p className="font-mono text-xs text-muted-foreground">
                  可以留空：留空时由应用代理访问 /api/media/&lt;key&gt;。
                </p>
              </div>

              <div className="flex items-center justify-between gap-4 rounded-md border p-3">
                <div className="min-w-0">
                  <Label htmlFor="storage-path-style">路径风格</Label>
                  <p className="font-mono text-xs text-muted-foreground">
                    MinIO 需要开启；AWS S3 一般关闭。
                  </p>
                </div>
                <Switch
                  id="storage-path-style"
                  checked={form.pathStyle}
                  onCheckedChange={(checked) => update("pathStyle", checked)}
                />
              </div>

              <div className="flex items-center justify-between gap-4 rounded-md border p-3">
                <div className="min-w-0">
                  <Label htmlFor="storage-auto-create">自动创建存储桶</Label>
                  <p className="font-mono text-xs text-muted-foreground">
                    存储桶不存在时自动创建。
                  </p>
                </div>
                <Switch
                  id="storage-auto-create"
                  checked={form.autoCreateBucket}
                  onCheckedChange={(checked) => update("autoCreateBucket", checked)}
                />
              </div>
            </>
          ) : (
            <p className="rounded-md border bg-muted/40 p-3 font-mono text-xs text-muted-foreground">
              当前使用本地磁盘：上传的文件写在服务器的上传目录里，访问地址形如
              /api/uploads/&lt;key&gt;。
            </p>
          )}

          <div className="flex flex-wrap items-center gap-3">
            <Button variant="outline" onClick={() => void handleTest()} disabled={testing}>
              {testing ? (
                <Loader2 className="animate-spin" aria-hidden="true" />
              ) : (
                <Plug aria-hidden="true" />
              )}
              测试连接
            </Button>
            <StatusButton status={saveStatus} successLabel="已保存" onClick={handleSave}>
              保存设置
            </StatusButton>
          </div>

          {testResult ? (
            <p
              className={cn(
                "rounded-md border p-3 font-mono text-xs",
                testResult.ok
                  ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
                  : "border-destructive/40 bg-destructive/10 text-destructive",
              )}
            >
              {testResult.message}
            </p>
          ) : null}

          <div className="rounded-md border bg-muted/40 p-3 font-mono text-xs text-muted-foreground">
            <p>
              docker compose 里的 MinIO：API http://localhost:{MINIO_API_PORT} ，控制台
              http://localhost:{MINIO_CONSOLE_PORT}
            </p>
            <p className="mt-1">
              当前驱动（{form.driver === "s3" ? "对象存储" : "本地磁盘"}）下上传文件的存放位置：
              {form.driver === "s3"
                ? `对象存储的「${form.bucket || "未填写"}」存储桶里`
                : "服务器的上传目录（UPLOAD_DIR）里"}
              ，按「年-月」分目录存放。
            </p>
          </div>
        </div>
      )}
    </section>
  );
}
