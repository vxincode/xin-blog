import { createTransport, type Transporter } from "nodemailer";
import { env } from "@/server/env";
import { writeLog } from "@/server/services/logs";
import { getProfile, getSetting, setSetting } from "@/server/services/settings";

/** 邮件设置，存放在 site_settings 的 "smtp" 分区 */
export interface SmtpSettings {
  /** 是否启用邮件发送与通知 */
  enabled: boolean;
  /** SMTP 服务器地址，例如 smtp.qq.com */
  host: string;
  /** SMTP 端口，SSL 一般 465，明文一般 587 */
  port: number;
  /** 是否使用 SSL 直连 */
  secure: boolean;
  /** 登录账号，留空表示不需要认证 */
  user: string;
  /** 登录密码 */
  pass: string;
  /** 发件人名称，显示在收件箱里 */
  fromName: string;
  /** 发件人地址 */
  fromEmail: string;
  /** 管理员收件地址，留空则用站点设置里的邮箱 */
  adminEmail: string;
  /** 收到新留言/评论时通知管理员 */
  notifyAdminOnMessage: boolean;
  /** 管理员回复后通知访客 */
  notifyVisitorOnReply: boolean;
  /** 收到友链申请时通知管理员 */
  notifyAdminOnLink: boolean;
}

const SMTP_KEY = "smtp";

export const defaultSmtpSettings: SmtpSettings = {
  enabled: Boolean(env.SMTP_HOST),
  host: env.SMTP_HOST,
  port: env.SMTP_PORT,
  secure: env.SMTP_SECURE,
  user: env.SMTP_USER,
  pass: env.SMTP_PASS,
  fromName: "",
  fromEmail: env.SMTP_FROM,
  adminEmail: "",
  notifyAdminOnMessage: true,
  notifyVisitorOnReply: true,
  notifyAdminOnLink: true,
};

export async function getSmtpSettings(): Promise<SmtpSettings> {
  return getSetting<SmtpSettings>(SMTP_KEY, defaultSmtpSettings);
}

/** 整体覆盖邮件设置 */
export async function updateSmtpSettings(value: SmtpSettings): Promise<SmtpSettings> {
  return setSetting<SmtpSettings>(SMTP_KEY, value);
}

/** 管理员收件地址：优先用邮件设置里的，留空则用站点设置里的邮箱 */
export async function resolveAdminEmail(settings?: SmtpSettings): Promise<string> {
  const current = settings ?? (await getSmtpSettings());
  const configured = current.adminEmail.trim();
  if (configured) return configured;
  const profile = await getProfile();
  return profile.email.trim();
}

interface TransportCache {
  signature: string;
  transporter: Transporter;
}

let transportCache: TransportCache | null = null;

function transportSignature(settings: SmtpSettings): string {
  return [settings.host, settings.port, settings.secure, settings.user, settings.pass].join("|");
}

/** 连接参数变了就重建 transport，否则复用 */
function getTransport(settings: SmtpSettings): Transporter {
  const signature = transportSignature(settings);
  if (!transportCache || transportCache.signature !== signature) {
    transportCache = {
      signature,
      transporter: createTransport({
        host: settings.host,
        port: settings.port,
        secure: settings.secure,
        ...(settings.user ? { auth: { user: settings.user, pass: settings.pass } } : {}),
        connectionTimeout: 10_000,
        greetingTimeout: 10_000,
        socketTimeout: 20_000,
      }),
    };
  }
  return transportCache.transporter;
}

/** 发件人地址：没填就退回登录账号 */
function buildFrom(settings: SmtpSettings): string | null {
  const address = settings.fromEmail.trim() || settings.user.trim();
  if (!address) return null;
  const name = settings.fromName.trim();
  return name ? `${name} <${address}>` : address;
}

export interface SendMailInput {
  to: string;
  subject: string;
  html: string;
  text?: string;
}

export interface SendMailResult {
  ok: boolean;
  /** 未发送（未启用或配置不完整） */
  skipped?: boolean;
  /** 跳过或失败的原因 */
  reason?: string;
  messageId?: string;
}

/**
 * 发一封邮件。
 * 未启用或配置不完整时返回 skipped，不抛异常；每次发送（成功或失败）都会写一条 mail 日志。
 * 传入 override 时用传入的配置发，方便「保存前先试」。
 */
export async function sendMail(input: SendMailInput, override?: SmtpSettings): Promise<SendMailResult> {
  const settings = override ?? (await getSmtpSettings());
  const to = input.to.trim();
  const subject = input.subject.trim() || "通知";

  if (!settings.enabled) {
    await writeLog("info", "mail", "邮件发送已跳过：未启用邮件功能", {
      to,
      subject,
      reason: "未启用邮件功能",
    });
    return { ok: false, skipped: true, reason: "未启用邮件功能" };
  }

  if (!settings.host) {
    await writeLog("warn", "mail", "邮件发送已跳过：缺少 SMTP 主机", {
      to,
      subject,
      reason: "缺少 SMTP 主机",
    });
    return { ok: false, skipped: true, reason: "缺少 SMTP 主机" };
  }

  const from = buildFrom(settings);
  if (!from) {
    await writeLog("warn", "mail", "邮件发送已跳过：缺少发件人地址", {
      to,
      subject,
      reason: "缺少发件人地址",
    });
    return { ok: false, skipped: true, reason: "缺少发件人地址" };
  }

  try {
    const info = await getTransport(settings).sendMail({
      from,
      to,
      subject,
      html: input.html,
      ...(input.text ? { text: input.text } : {}),
    });
    await writeLog("info", "mail", `邮件已发送：${subject}`, { to, subject, messageId: info.messageId });
    return { ok: true, messageId: info.messageId };
  } catch (error) {
    const reason = (error as Error)?.message || String(error);
    await writeLog("error", "mail", `邮件发送失败：${subject}`, { to, subject, error: reason });
    return { ok: false, reason };
  }
}
