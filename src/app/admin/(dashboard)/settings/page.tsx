import type { Metadata } from "next";
import { PageHeader } from "@/components/admin/page-header";
import { PasswordForm } from "@/components/admin/password-form";
import { SettingsForm } from "@/components/admin/settings-form";
import { getProfile } from "@/server/services/settings";

export const metadata: Metadata = {
  title: "站点设置",
};

export default async function AdminSettingsPage() {
  const profile = await getProfile();

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="站点设置" description="站点的基本信息、页面文案与账号安全。" />

      <SettingsForm
        profile={profile}
        security={
          <section className="rounded-lg border bg-card p-4">
            <h2 className="text-sm font-medium">修改密码</h2>
            <p className="mt-0.5 font-mono text-xs text-muted-foreground">
              新密码至少 8 位，修改后其它设备需要重新登录。
            </p>
            <div className="mt-4">
              <PasswordForm />
            </div>
          </section>
        }
      />
    </div>
  );
}
