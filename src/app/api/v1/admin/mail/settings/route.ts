import { type NextRequest } from "next/server";
import { requireAdmin } from "@/server/auth/session";
import { handle, ok } from "@/server/lib/response";
import { writeLog } from "@/server/services/logs";
import { getSmtpSettings, updateSmtpSettings } from "@/server/services/mailer";
import { smtpSettingsSchema } from "@/server/validators/mail";

/** 读取邮件设置 */
export async function GET(request: NextRequest) {
  return handle(async () => {
    await requireAdmin(request);
    const settings = await getSmtpSettings();
    // 密码不回传给浏览器：表单里留空表示「沿用已保存的值」
    return ok({ ...settings, pass: "" });
  });
}

/** 整体保存邮件设置 */
export async function PUT(request: NextRequest) {
  return handle(async () => {
    await requireAdmin(request);
    const input = smtpSettingsSchema.parse(await request.json());
    const stored = await getSmtpSettings();
    // 密码留空 = 不修改
    const saved = await updateSmtpSettings({ ...input, pass: input.pass || stored.pass });
    await writeLog(
      "info",
      "mail",
      `邮件设置已更新：${saved.enabled ? "已启用" : "未启用"}`,
      { host: saved.host, port: saved.port, secure: saved.secure },
    );
    return ok({ ...saved, pass: "" });
  });
}
