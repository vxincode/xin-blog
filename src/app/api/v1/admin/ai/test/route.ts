import { type NextRequest } from "next/server";
import { testAiConnection } from "@/server/ai/summary";
import { requireAdmin } from "@/server/auth/session";
import { handle, ok } from "@/server/lib/response";
import { getAiSettings } from "@/server/services/ai";
import { aiSettingsDraftSchema } from "@/server/validators/ai";

/** 测试接口：带 settings 时用表单里还没保存的配置（API Key 留空则沿用已保存的值） */
export async function POST(request: NextRequest) {
  return handle(async () => {
    await requireAdmin(request);
    const body = (await request.json().catch(() => ({}))) as { settings?: unknown };

    let settings = await getAiSettings();
    if (body.settings) {
      const draft = aiSettingsDraftSchema.parse(body.settings);
      settings = { ...draft, apiKey: draft.apiKey || settings.apiKey };
    }

    return ok(await testAiConnection(settings));
  });
}
