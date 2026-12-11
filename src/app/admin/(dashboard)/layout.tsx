import { redirect } from "next/navigation";
import { AdminShell } from "@/components/admin/admin-shell";
import { getSession } from "@/server/auth/session";
import { getProfile } from "@/server/services/settings";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const session = await getSession();
  if (!session) redirect("/admin/login");

  const profile = await getProfile();

  return (
    <AdminShell
      brand={profile.brand}
      displayName={session.displayName || session.username}
    >
      {children}
    </AdminShell>
  );
}
