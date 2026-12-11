import { type NextRequest } from "next/server";
import { requireAdmin } from "@/server/auth/session";
import { handle, ok } from "@/server/lib/response";
import { writeLog } from "@/server/services/logs";
import { getStorageSettings, updateStorageSettings } from "@/server/services/storage";
import { storageSettingsDraftSchema, storageSettingsSchema } from "@/server/validators/storage";

export async function GET(request: NextRequest) {
  return handle(async () => {
    await requireAdmin(request);
    const settings = await getStorageSettings();
    // 密钥不回传给浏览器：表单里留空表示「沿用已保存的值」
    return ok({ ...settings, secretKey: "" });
  });
}

export async function PUT(request: NextRequest) {
  return handle(async () => {
    await requireAdmin(request);
    const draft = storageSettingsDraftSchema.parse(await request.json());
    const stored = await getStorageSettings();
    // Secret Key 留空 = 不修改
    const input = storageSettingsSchema.parse({
      ...draft,
      secretKey: draft.secretKey || stored.secretKey,
    });
    const saved = await updateStorageSettings(input);
    await writeLog("info", "storage", `对象存储设置已更新：${saved.driver === "s3" ? `MinIO/S3（${saved.bucket}）` : "本地磁盘"}`);
    return ok({ ...saved, secretKey: "" });
  });
}
