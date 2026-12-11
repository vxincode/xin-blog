import { z } from "zod";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** 邮件设置：整体提交，缺省字段用默认值补齐 */
export const smtpSettingsSchema = z
  .object({
    /** 是否启用邮件发送与通知 */
    enabled: z.boolean().default(false),
    /** SMTP 服务器地址，例如 smtp.qq.com */
    host: z.string().trim().max(200).default(""),
    /** SMTP 端口，SSL 一般 465，明文一般 587 */
    port: z
      .number({ message: "端口必须是数字" })
      .int("端口必须是整数")
      .min(1, "端口需在 1-65535 之间")
      .max(65535, "端口需在 1-65535 之间")
      .default(465),
    /** 是否使用 SSL 直连 */
    secure: z.boolean().default(true),
    /** 登录账号，留空表示不需要认证 */
    user: z.string().trim().max(200).default(""),
    /** 登录密码 */
    pass: z.string().max(300).default(""),
    /** 发件人名称，显示在收件箱里 */
    fromName: z.string().trim().max(60).default(""),
    /** 发件人地址 */
    fromEmail: z.string().trim().max(120).default(""),
    /** 管理员收件地址，留空则用站点设置里的邮箱 */
    adminEmail: z.string().trim().max(120).default(""),
    /** 收到新留言/评论时通知管理员 */
    notifyAdminOnMessage: z.boolean().default(true),
    /** 管理员回复后通知访客 */
    notifyVisitorOnReply: z.boolean().default(true),
    /** 收到友链申请时通知管理员 */
    notifyAdminOnLink: z.boolean().default(true),
  })
  .superRefine((value, ctx) => {
    if (value.fromEmail && !EMAIL_PATTERN.test(value.fromEmail)) {
      ctx.addIssue({ code: "custom", path: ["fromEmail"], message: "发件人地址格式不正确" });
    }
    if (value.adminEmail && !EMAIL_PATTERN.test(value.adminEmail)) {
      ctx.addIssue({ code: "custom", path: ["adminEmail"], message: "管理员收件邮箱格式不正确" });
    }
    if (!value.enabled) return;

    if (!value.host) {
      ctx.addIssue({ code: "custom", path: ["host"], message: "启用邮件后需要填写 SMTP 主机" });
    }
    if (!value.fromEmail && !value.user) {
      ctx.addIssue({ code: "custom", path: ["fromEmail"], message: "启用邮件后需要填写发件人地址" });
    }
  });

export type SmtpSettingsInput = z.infer<typeof smtpSettingsSchema>;

/** 发送测试邮件：to 留空则发给管理员邮箱；settings 带上就用表单里还没保存的配置 */
export const mailTestSchema = z.object({
  to: z
    .string()
    .trim()
    .max(120)
    .refine((value) => value === "" || EMAIL_PATTERN.test(value), "收件邮箱格式不正确")
    .optional(),
  settings: smtpSettingsSchema.optional(),
});
