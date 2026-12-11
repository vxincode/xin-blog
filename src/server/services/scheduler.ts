import { env } from "@/server/env";
import { clearLogs, writeLog } from "@/server/services/logs";
import { acquireLock, releaseLock } from "@/server/redis";
import {
  createBackup,
  getOpsSettings,
  hasBackupToday,
  pruneBackups,
} from "@/server/services/ops";

const TIMEZONE = env.SITE_TIMEZONE;

/** 检查间隔：每 60 秒看一次 */
const CHECK_INTERVAL_MS = 60_000;

/** 清理类任务最短间隔，避免每分钟都跑一次 DELETE */
const CLEANUP_MIN_INTERVAL_MS = 60 * 60 * 1000;

export type OpsTask = "backup" | "cleanup-logs" | "prune-backups";

export interface TaskResult {
  task: OpsTask;
  message: string;
  detail?: Record<string, unknown>;
}

const globalForScheduler = globalThis as unknown as {
  opsScheduler?: NodeJS.Timeout;
  opsSchedulerLastCleanup?: number;
};

/** 当前时间在站点时区里的「当天第几分钟」 */
function minutesOfDay(date: Date): number {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: TIMEZONE,
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    hourCycle: "h23",
  }).formatToParts(date);
  const hour = Number(parts.find((part) => part.type === "hour")?.value ?? "0");
  const minute = Number(parts.find((part) => part.type === "minute")?.value ?? "0");
  return hour * 60 + minute;
}

function parseTime(value: string): number {
  const [hour, minute] = value.split(":").map(Number);
  if (!Number.isFinite(hour) || !Number.isFinite(minute)) return 0;
  return hour * 60 + minute;
}

/** 执行一个运维任务 */
export async function runTask(task: OpsTask): Promise<TaskResult> {
  switch (task) {
    case "backup": {
      // 同一时间只允许一个备份在跑：手动触发与定时任务可能撞在一起
      const locked = await acquireLock("ops:backup", 600);
      if (!locked) return { task, message: "已有备份任务在执行，已跳过" };
      try {
        const result = await createBackup();
        return {
          task,
          message: `已创建备份 ${result.name}`,
          detail: { name: result.name, size: result.size, tables: result.tables },
        };
      } finally {
        await releaseLock("ops:backup");
      }
    }
    case "cleanup-logs": {
      const settings = await getOpsSettings();
      const days = settings.logsKeepDays;
      const deleted = await clearLogs(days > 0 ? days : undefined);
      await writeLog("info", "ops", `已清理 ${days} 天前的日志，共 ${deleted} 条`, {
        days,
        deleted,
      });
      return { task, message: `已清理 ${deleted} 条日志`, detail: { deleted, days } };
    }
    case "prune-backups": {
      const settings = await getOpsSettings();
      const removed = await pruneBackups(settings.backupKeep);
      await writeLog("info", "ops", `已清理旧备份，共 ${removed.length} 份`, {
        keep: settings.backupKeep,
        removed,
      });
      return {
        task,
        message: `已删除 ${removed.length} 份旧备份`,
        detail: { removed, keep: settings.backupKeep },
      };
    }
    default:
      throw new Error(`未知的运维任务：${task}`);
  }
}

/** 下一次自动备份的时间；没开自动备份时返回 null */
export async function getNextRunAt(): Promise<Date | null> {
  const settings = await getOpsSettings();
  if (!settings.autoBackup) return null;

  const target = parseTime(settings.backupTime);
  const now = new Date();
  let delta = target - minutesOfDay(now);
  if (delta < 0) delta += 24 * 60;
  return new Date(now.getTime() + delta * 60 * 1000);
}

let ticking = false;

/** 定时器的主循环。上一轮还没跑完就跳过这一轮，避免并发备份 */
async function tick(): Promise<void> {
  if (ticking) return;
  ticking = true;
  try {
    const settings = await getOpsSettings();

    if (settings.autoBackup) {
      const now = new Date();
      const due = minutesOfDay(now) >= parseTime(settings.backupTime);
      if (due && !(await hasBackupToday())) {
        await runTask("backup");
      }
    }

    if (settings.cleanupEnabled) {
      const last = globalForScheduler.opsSchedulerLastCleanup ?? 0;
      if (Date.now() - last >= CLEANUP_MIN_INTERVAL_MS) {
        globalForScheduler.opsSchedulerLastCleanup = Date.now();
        await runTask("prune-backups");
        await runTask("cleanup-logs");
      }
    }
  } catch (error) {
    console.warn("[scheduler] 定时任务执行失败", error);
  } finally {
    ticking = false;
  }
}

/**
 * 启动进程内定时器。
 * 用 globalThis 记录句柄，避免开发模式热更新时重复启动。
 */
export function startScheduler(): void {
  if (globalForScheduler.opsScheduler) return;
  if (process.env.NEXT_PHASE === "phase-production-build") return;

  const timer = setInterval(() => {
    void tick();
  }, CHECK_INTERVAL_MS);
  // 不阻止进程退出
  timer.unref?.();
  globalForScheduler.opsScheduler = timer;

  console.info(
    `[scheduler] 定时任务已启动：每 ${CHECK_INTERVAL_MS / 1000} 秒检查一次（时区 ${TIMEZONE}）`,
  );

  void tick();
}

/** 定时器是否已经在跑（运维页与排查问题时用） */
export function isSchedulerRunning(): boolean {
  return Boolean(globalForScheduler.opsScheduler);
}
