import "dotenv/config";
import { z } from "zod";

const schema = z.object({
  DATABASE_URL: z.string().min(1, "缺少 DATABASE_URL"),
  REDIS_URL: z.string().min(1).default("redis://127.0.0.1:6379"),
  AUTH_SECRET: z.string().min(16, "AUTH_SECRET 至少 16 位"),
  SITE_URL: z.string().url().default("http://localhost:3000"),
  /** 站点时区：定时备份与日志清理按它判断「今天」 */
  SITE_TIMEZONE: z.string().min(1).default("Asia/Shanghai"),
  ADMIN_USERNAME: z.string().min(1).default("admin"),
  ADMIN_PASSWORD: z.string().optional(),
  AI_BASE_URL: z.string().default("https://api.openai.com/v1"),
  AI_API_KEY: z.string().default(""),
  AI_MODEL: z.string().min(1).default("gpt-4o-mini"),
  AI_AUTO_SUMMARY: z
    .string()
    .default("true")
    .transform((value) => value === "true" || value === "1"),
  UPLOAD_DIR: z.string().min(1).default("./uploads"),
  BACKUP_DIR: z.string().min(1).default("./backups"),
  // 对象存储（S3 兼容，MinIO / 云厂商 OSS 均可）。后台「设置 → 对象存储」优先于这里
  STORAGE_DRIVER: z.enum(["local", "s3"]).default("local"),
  S3_ENDPOINT: z.string().default(""),
  S3_REGION: z.string().default("us-east-1"),
  S3_BUCKET: z.string().default(""),
  S3_ACCESS_KEY: z.string().default(""),
  S3_SECRET_KEY: z.string().default(""),
  S3_PUBLIC_URL: z.string().default(""),
  S3_PATH_STYLE: z
    .string()
    .default("true")
    .transform((value) => value === "true" || value === "1"),
  S3_AUTO_CREATE_BUCKET: z
    .string()
    .default("true")
    .transform((value) => value === "true" || value === "1"),
  // 邮件：后台「设置 → 邮件」优先于这里
  SMTP_HOST: z.string().default(""),
  SMTP_PORT: z.coerce.number().int().min(1).max(65535).default(465),
  SMTP_SECURE: z
    .string()
    .default("true")
    .transform((value) => value === "true" || value === "1"),
  SMTP_USER: z.string().default(""),
  SMTP_PASS: z.string().default(""),
  SMTP_FROM: z.string().default(""),
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
});

export const env = schema.parse(process.env);

export const isProd = env.NODE_ENV === "production";
