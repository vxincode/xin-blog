import { type NextRequest } from "next/server";
import { requireAdmin } from "@/server/auth/session";
import { handle, ok } from "@/server/lib/response";
import { getAiSettings, updateAiSettings } from "@/server/services/ai";
import { writeLog } from "@/server/services/logs";
import { aiSettingsDraftSchema, aiSettingsSchema } from "@/server/validators/ai";

export async function GET(request: NextRequest) {
  return handle(async () => {
    await requireAdmin(request);
    const settings = await getAiSettings();
    // API Key 不回传给浏览器：表单里留空表示「沿用已保存的值」
    return ok({ ...settings, apiKey: "", hasApiKey: Boolean(settings.apiKey) });
  });
}

export async function PUT(request: NextRequest) {
  return handle(async () => {
    await requireAdmin(request);
    const draft = aiSettingsDraftSchema.parse(await request.json());
    const stored = await getAiSettings();
    // API Key 留空 = 不修改
    const input = aiSettingsSchema.parse({ ...draft, apiKey: draft.apiKey || stored.apiKey });
    const saved = await updateAiSettings(input);

    await writeLog("info", "ops", `AI 摘要设置已更新：${saved.enabled ? "已启用" : "已关闭"}`, {
      enabled: saved.enabled,
      autoSummary: saved.autoSummary,
      model: saved.model,
      hasApiKey: Boolean(saved.apiKey),
    });

    return ok({ ...saved, apiKey: "", hasApiKey: Boolean(saved.apiKey) });
  });
}
