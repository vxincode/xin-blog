import { type NextRequest } from "next/server";
import { requireAdmin } from "@/server/auth/session";
import { handle, ok } from "@/server/lib/response";
import { getStorageSettings, testStorageConnection } from "@/server/services/storage";
import { storageSettingsDraftSchema } from "@/server/validators/storage";

/** 测试连接：带 settings 时用传入的配置（保存前先试），不带则测当前配置 */
export async function POST(request: NextRequest) {
  return handle(async () => {
    await requireAdmin(request);
    const body = (await request.json().catch(() => ({}))) as { settings?: unknown };
    let settings;
    if (body.settings) {
      const draft = storageSettingsDraftSchema.parse(body.settings);
      const stored = await getStorageSettings();
      // 表单里的 Secret Key 留空 = 沿用已保存的值
      settings = { ...draft, secretKey: draft.secretKey || stored.secretKey };
    }
    return ok(await testStorageConnection(settings));
  });
}
