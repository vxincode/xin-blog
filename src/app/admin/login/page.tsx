import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { LoginForm } from "@/components/admin/login-form";
import { PixelLogo } from "@/components/site/pixel-text";
import { getSession } from "@/server/auth/session";
import { getProfile } from "@/server/services/settings";

export const metadata: Metadata = {
  title: "登录",
};

export default async function AdminLoginPage() {
  const [session, profile] = await Promise.all([getSession(), getProfile()]);
  if (session) redirect("/admin");

  return (
    <div className="flex min-h-dvh items-center justify-center px-4 py-16">
      <div className="w-full max-w-sm">
        <div className="mb-8 flex flex-col items-center gap-3 text-center">
          <PixelLogo text={profile.brand} className="h-6 w-auto" title={profile.name} />
          <p className="font-mono text-xs tracking-widest text-muted-foreground">后台管理</p>
        </div>

        <div className="rounded-lg border bg-card p-6">
          <LoginForm />
        </div>

        <p className="mt-6 text-center font-mono text-xs text-muted-foreground">
          {profile.name} · ADMIN CONSOLE
        </p>
      </div>
    </div>
  );
}
