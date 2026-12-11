import { env } from "@/server/env";
import { getSmtpSettings, resolveAdminEmail, sendMail } from "@/server/services/mailer";
import { getProfile } from "@/server/services/settings";

/** 通知里用到的留言信息 */
export interface NotifiableMessage {
  id: number;
  postId?: number | null;
  nickname: string;
  email?: string;
  content: string;
  status?: string;
}

/** 通知里用到的友链信息 */
export interface NotifiableLink {
  id: number;
  name: string;
  url: string;
  description?: string;
}

/** HTML 转义：留言、昵称等都是访客输入，进邮件正文前必须转义 */
export function escapeHtml(value: string): string {
  const map: Record<string, string> = {
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  };
  return value.replace(/[&<>"']/g, (char) => map[char] ?? char);
}

/** 摘要：压缩空白并截断 */
function excerpt(value: string, max = 200): string {
  const text = value.replace(/\s+/g, " ").trim();
  if (!text) return "（空）";
  return text.length > max ? `${text.slice(0, max)}…` : text;
}

/** 简洁的中文邮件正文 */
function mailLayout(
  title: string,
  rows: Array<[string, string]>,
  action?: { text: string; url: string },
): string {
  const body = rows
    .map(
      ([label, value]) =>
        `<p style="margin:0 0 8px"><strong style="color:#111827">${escapeHtml(label)}：</strong>${escapeHtml(value)}</p>`,
    )
    .join("");
  const button = action
    ? `<p style="margin:20px 0 0"><a href="${escapeHtml(action.url)}" style="display:inline-block;padding:8px 16px;border-radius:6px;background:#111827;color:#ffffff;text-decoration:none;font-size:13px">${escapeHtml(action.text)}</a></p>`
    : "";
  return [
    `<div style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI','PingFang SC','Microsoft YaHei',sans-serif;font-size:14px;line-height:1.8;color:#374151">`,
    `<h2 style="margin:0 0 16px;font-size:16px;color:#111827">${escapeHtml(title)}</h2>`,
    body,
    button,
    `</div>`,
  ].join("");
}

/** 纯文本版本，方便不支持 HTML 的客户端 */
function mailText(title: string, rows: Array<[string, string]>, link?: string): string {
  const body = rows.map(([label, value]) => `${label}：${value}`).join("\n");
  return link ? `${title}\n\n${body}\n\n${link}` : `${title}\n\n${body}`;
}

/**
 * 通知管理员：有新的留言/评论。
 * 不抛异常，调用方 `void fn().catch(() => {})` 即可。
 */
export async function notifyAdminNewMessage(message: NotifiableMessage): Promise<void> {
  try {
    const settings = await getSmtpSettings();
    // 未启用邮件时直接返回，避免每条留言都写一条「已跳过」日志
    if (!settings.enabled || !settings.notifyAdminOnMessage) return;

    const to = await resolveAdminEmail(settings);
    if (!to) return;

    const profile = await getProfile();
    const pending = message.status === "pending";
    const title = pending
      ? `【${profile.name}】收到一条待审核的留言`
      : `【${profile.name}】收到一条新的留言`;
    const url = `${env.SITE_URL}/admin/messages`;
    const rows: Array<[string, string]> = [
      ["昵称", message.nickname],
      ["内容", excerpt(message.content, 300)],
      ["状态", pending ? "待审核（通过后才会显示在站内）" : "已发布"],
    ];

    await sendMail({
      to,
      subject: title,
      html: mailLayout(title, rows, { text: "去后台处理", url }),
      text: mailText(title, rows, url),
    });
  } catch (error) {
    console.warn("[mail] 留言通知失败", error);
  }
}

/**
 * 通知访客：管理员回复了留言。访客没留邮箱时跳过。
 */
export async function notifyVisitorOnReply(
  message: NotifiableMessage,
  replyContent: string,
): Promise<void> {
  try {
    const settings = await getSmtpSettings();
    if (!settings.enabled || !settings.notifyVisitorOnReply) return;

    const to = (message.email ?? "").trim();
    if (!to) return;

    const profile = await getProfile();
    const title = `【${profile.name}】你的留言收到了回复`;
    const url = message.postId ? `${env.SITE_URL}/blog` : `${env.SITE_URL}/guestbook`;
    const rows: Array<[string, string]> = [
      ["你的留言", excerpt(message.content, 200)],
      ["回复内容", excerpt(replyContent, 500)],
    ];

    await sendMail({
      to,
      subject: title,
      html: mailLayout(title, rows, { text: "查看留言", url }),
      text: mailText(title, rows, url),
    });
  } catch (error) {
    console.warn("[mail] 回复通知失败", error);
  }
}

/**
 * 通知管理员：有新的友链申请。
 */
export async function notifyAdminLinkApplication(link: NotifiableLink): Promise<void> {
  try {
    const settings = await getSmtpSettings();
    if (!settings.enabled || !settings.notifyAdminOnLink) return;

    const to = await resolveAdminEmail(settings);
    if (!to) return;

    const profile = await getProfile();
    const title = `【${profile.name}】收到一条新的友链申请`;
    const url = `${env.SITE_URL}/admin/links`;
    const rows: Array<[string, string]> = [
      ["站点名称", link.name],
      ["网址", link.url],
      ["描述", excerpt(link.description ?? "", 200)],
    ];

    await sendMail({
      to,
      subject: title,
      html: mailLayout(title, rows, { text: "去后台审核", url }),
      text: mailText(title, rows, url),
    });
  } catch (error) {
    console.warn("[mail] 友链申请通知失败", error);
  }
}
