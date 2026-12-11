import type { Metadata } from "next";
import { OpsBackups } from "@/components/admin/ops-backups";
import { OpsCache } from "@/components/admin/ops-cache";
import { OpsLogs } from "@/components/admin/ops-logs";
import { OpsStatus } from "@/components/admin/ops-status";
import { OpsTasks } from "@/components/admin/ops-tasks";
import { PageHeader } from "@/components/admin/page-header";

export const metadata: Metadata = {
  title: "运维",
};

export default function AdminOpsPage() {
  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="运维" description="系统状态、缓存清理、数据备份、日志与定时任务。" />

      <OpsStatus />

      <div className="grid gap-4 lg:grid-cols-2">
        <OpsCache />
        <OpsTasks />
      </div>

      <OpsBackups />
      <OpsLogs />
    </div>
  );
}
