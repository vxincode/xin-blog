import { type NextRequest } from "next/server";
import { requireAdmin } from "@/server/auth/session";
import { ApiError, handle, ok } from "@/server/lib/response";
import { getSmtpSettings, resolveAdminEmail, sendMail, type SmtpSettings } from "@/server/services/mailer";
import { escapeHtml } from "@/server/services/notifications";
import { getProfile } from "@/server/services/settings";
import { mailTestSchema } from "@/server/validators/mail";

/**
 * 发送测试邮件。
 * body 里带 settings 时用表单里还没保存的配置（不受启用开关限制），否则用已保存的配置。
 * to 留空则发给管理员邮箱，再留空就用站点设置里的邮箱。
 */
export async function POST(request: NextRequest) {
  return handle(async () => {
    await requireAdmin(request);
    const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
    const { to, settings } = mailTestSchema.parse(body);

    const stored = await getSmtpSettings();
    const effective: SmtpSettings = {
      ...(settings ?? stored),
      // 表单里的密码留空 = 沿用已保存的值
      pass: settings?.pass || stored.pass,
      enabled: true,
    };
    const target = (to ?? "").trim() || (await resolveAdminEmail(effective));
    if (!target) throw new ApiError("请填写收件邮箱", 400);

    const profile = await getProfile();
    const subject = `【${profile.name}】测试邮件`;
    const html = [
      `<div style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI','PingFang SC','Microsoft YaHei',sans-serif;font-size:14px;line-height:1.8;color:#374151">`,
      `<h2 style="margin:0 0 16px;font-size:16px;color:#111827">${escapeHtml(subject)}</h2>`,
      `<p style="margin:0 0 8px">这是一封来自「${escapeHtml(profile.name)}」的测试邮件，说明 SMTP 配置可用。</p>`,
      `<p style="margin:0">发送时间：${escapeHtml(new Date().toLocaleString("zh-CN"))}</p>`,
      `</div>`,
    ].join("");

    const result = await sendMail({ to: target, subject, html, text: `${subject}\n\n这是一封测试邮件。` }, effective);
    const message = result.ok ? `测试邮件已发送到 ${target}` : (result.reason ?? "发送失败");
    return ok({ ok: result.ok, message });
  });
}
