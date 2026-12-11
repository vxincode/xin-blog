import { z } from "zod";

/**
 * 表单提交的原始结构。
 * 字段都必须带上（带默认值的话，漏传一个字段就会把已保存的配置重置）；
 * API Key 允许留空，表示沿用已保存的值（接口不会把密钥回传给浏览器）。
 */
export const aiSettingsDraftSchema = z.object({
  enabled: z.boolean(),
  autoSummary: z.boolean(),
  baseUrl: z.string().trim().max(300),
  apiKey: z.string().trim().max(300),
  model: z.string().trim().max(120),
});

/** 合并 API Key 之后的完整配置 */
export const aiSettingsSchema = aiSettingsDraftSchema.superRefine((value, ctx) => {
  if (value.baseUrl && !/^https?:\/\//i.test(value.baseUrl)) {
    ctx.addIssue({
      code: "custom",
      path: ["baseUrl"],
      message: "接口地址需要以 http:// 或 https:// 开头",
    });
  }
  // 没有 API Key 时走本地规则摘要，接口地址与模型可以留空
  if (!value.apiKey) return;
  if (!value.baseUrl) {
    ctx.addIssue({ code: "custom", path: ["baseUrl"], message: "填写 API Key 时需要接口地址" });
  }
  if (!value.model) {
    ctx.addIssue({ code: "custom", path: ["model"], message: "填写 API Key 时需要模型名称" });
  }
});

export type AiSettingsInput = z.infer<typeof aiSettingsSchema>;
