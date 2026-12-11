import { z } from "zod";

/** 运维设置：自动备份时间、备份保留份数与日志保留天数 */
export const opsSettingsSchema = z.object({
  autoBackup: z.boolean(),
  backupTime: z
    .string()
    .trim()
    .regex(/^([01]\d|2[0-3]):[0-5]\d$/, "备份时间需要是 HH:mm 格式"),
  backupKeep: z.number().int().min(1, "至少保留 1 份备份").max(365),
  cleanupEnabled: z.boolean(),
  logsKeepDays: z.number().int().min(1, "日志至少保留 1 天").max(3650),
});

/** 缓存清理范围 */
export const cacheScopeSchema = z.object({
  scope: z.enum(["site", "dedupe", "all"]),
});

/** 可手动触发的运维任务 */
export const opsTaskSchema = z.object({
  task: z.enum(["backup", "cleanup-logs", "prune-backups"]),
});

/** 备份文件名：只允许 backup-xxx.json，防止目录穿越 */
export const backupNameSchema = z
  .string()
  .trim()
  .min(1, "缺少备份文件名")
  .max(120, "备份文件名过长")
  .regex(/^backup-[A-Za-z0-9_-]+\.json$/, "备份文件名不合法")
  .refine((value) => !value.includes(".."), "备份文件名不合法");

/** 备份快照：所有表（不含日志）的行数据 */
export const backupSnapshotSchema = z.object({
  version: z.literal(1, "只支持 version 为 1 的备份"),
  createdAt: z.string().min(1, "缺少创建时间"),
  tables: z.record(z.string(), z.array(z.record(z.string(), z.unknown()))),
});

/** 恢复：要么给备份文件名，要么给上传的快照 */
export const restoreSchema = z
  .object({
    name: backupNameSchema.optional(),
    snapshot: backupSnapshotSchema.optional(),
  })
  .refine((value) => Boolean(value.name) || Boolean(value.snapshot), {
    message: "请提供备份文件名或上传的快照",
    path: ["name"],
  });

export type OpsSettingsInput = z.infer<typeof opsSettingsSchema>;
export type CacheScopeInput = z.infer<typeof cacheScopeSchema>;
export type OpsTaskInput = z.infer<typeof opsTaskSchema>;
export type BackupSnapshotInput = z.infer<typeof backupSnapshotSchema>;
export type RestoreInput = z.infer<typeof restoreSchema>;
