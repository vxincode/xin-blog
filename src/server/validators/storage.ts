import { z } from "zod";

const BUCKET_PATTERN = /^[a-zA-Z0-9][a-zA-Z0-9.-]{1,61}[a-zA-Z0-9]$/;

/**
 * 表单提交的原始结构。
 * 字段都必须带上：带默认值的话，漏传一个字段就会把已保存的配置重置成默认值。
 * Secret Key 允许留空，表示沿用已保存的值（接口不会把密钥回传给浏览器）。
 */
export const storageSettingsDraftSchema = z.object({
  driver: z.enum(["local", "s3"]),
  endpoint: z.string().trim().max(300),
  region: z.string().trim().max(60),
  bucket: z.string().trim().max(120),
  accessKey: z.string().trim().max(200),
  secretKey: z.string().trim().max(300),
  publicUrl: z.string().trim().max(300),
  pathStyle: z.boolean(),
  autoCreateBucket: z.boolean(),
});

/** 合并密钥之后的完整配置：驱动为对象存储时，连接信息必须齐全 */
export const storageSettingsSchema = storageSettingsDraftSchema.superRefine((value, ctx) => {
  if (value.driver !== "s3") return;

  if (!/^https?:\/\//i.test(value.endpoint)) {
    ctx.addIssue({
      code: "custom",
      path: ["endpoint"],
      message: "Endpoint 需要以 http:// 或 https:// 开头",
    });
  }
  if (!BUCKET_PATTERN.test(value.bucket)) {
    ctx.addIssue({
      code: "custom",
      path: ["bucket"],
      message: "存储桶名称需为 3-63 位字母、数字、点或连字符，且以字母或数字开头结尾",
    });
  }
  if (!value.accessKey) {
    ctx.addIssue({ code: "custom", path: ["accessKey"], message: "请填写 Access Key" });
  }
  if (!value.secretKey) {
    ctx.addIssue({ code: "custom", path: ["secretKey"], message: "请填写 Secret Key" });
  }
  if (value.publicUrl && !/^https?:\/\//i.test(value.publicUrl)) {
    ctx.addIssue({
      code: "custom",
      path: ["publicUrl"],
      message: "对外访问地址需要以 http:// 或 https:// 开头",
    });
  }
});

export type StorageSettingsInput = z.infer<typeof storageSettingsSchema>;
