"use client";

import {
  FileText,
  Image as ImageIcon,
  LayoutDashboard,
  Link2,
  LogOut,
  Menu,
  MessageSquare,
  MessagesSquare,
  Server,
  Settings,
  Tags,
  X,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { PixelLogo } from "@/components/site/pixel-text";
import { Button } from "@/components/ui/button";
import { adminApi, errorMessage } from "@/lib/admin-api";
import { cn } from "@/lib/utils";

const NAV_ITEMS = [
  { href: "/admin", label: "仪表盘", icon: LayoutDashboard },
  { href: "/admin/posts", label: "文章", icon: FileText },
  { href: "/admin/categories", label: "分类", icon: Tags },
  { href: "/admin/moments", label: "说说", icon: MessagesSquare },
  { href: "/admin/messages", label: "留言", icon: MessageSquare },
  { href: "/admin/links", label: "友链", icon: Link2 },
  { href: "/admin/media", label: "媒体库", icon: ImageIcon },
  { href: "/admin/ops", label: "运维", icon: Server },
  { href: "/admin/settings", label: "设置", icon: Settings },
];

function isActive(pathname: string, href: string): boolean {
  if (href === "/admin") return pathname === "/admin";
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function AdminShell({
  brand,
  displayName,
  children,
}: {
  brand: string;
  displayName: string;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  async function handleLogout() {
    if (loggingOut) return;
    setLoggingOut(true);
    try {
      await adminApi.post("/api/v1/auth/logout");
      toast.success("已退出登录");
      router.push("/admin/login");
      router.refresh();
    } catch (err) {
      toast.error(errorMessage(err, "退出登录失败"));
      setLoggingOut(false);
    }
  }

  const nav = (
    <nav className="flex flex-col gap-0.5">
      {NAV_ITEMS.map((item) => {
        const active = isActive(pathname, item.href);
        const Icon = item.icon;
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={() => setMenuOpen(false)}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex items-center gap-2.5 rounded-md px-2.5 py-2 text-sm transition-colors",
              active
                ? "bg-accent text-accent-foreground"
                : "text-muted-foreground hover:bg-accent-muted hover:text-foreground",
            )}
          >
            <Icon className="size-4" aria-hidden="true" />
            <span>{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );

  return (
    <div className="min-h-dvh">
      {/* 侧边栏（≥1024px） */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[220px] flex-col border-r border-line bg-background lg:flex">
        <div className="flex h-14 items-center gap-2.5 border-b border-line px-4">
          <PixelLogo text={brand} className="h-4 w-auto" />
          <span className="font-mono text-xs tracking-widest text-muted-foreground">后台</span>
        </div>

        <div className="flex-1 overflow-y-auto px-2 py-3">{nav}</div>

        <div className="border-t border-line px-3 py-3">
          <p className="truncate text-sm">{displayName}</p>
          <Button
            variant="ghost"
            size="sm"
            className="mt-1.5 w-full justify-start px-0 text-muted-foreground"
            onClick={handleLogout}
            disabled={loggingOut}
          >
            <LogOut aria-hidden="true" />
            {loggingOut ? "退出中…" : "退出登录"}
          </Button>
        </div>
      </aside>

      {/* 顶部栏（小屏） */}
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-line bg-background px-4 lg:hidden">
        <div className="flex items-center gap-2.5">
          <PixelLogo text={brand} className="h-4 w-auto" />
          <span className="font-mono text-xs tracking-widest text-muted-foreground">后台</span>
        </div>
        <Button
          variant="ghost"
          size="icon"
          aria-label={menuOpen ? "收起导航" : "展开导航"}
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen((open) => !open)}
        >
          {menuOpen ? <X aria-hidden="true" /> : <Menu aria-hidden="true" />}
        </Button>
      </header>

      {menuOpen ? (
        <div className="border-b border-line bg-background px-2 py-3 lg:hidden">
          {nav}
          <div className="mt-3 flex items-center justify-between border-t border-line px-2.5 pt-3">
            <span className="text-sm text-muted-foreground">{displayName}</span>
            <Button
              variant="ghost"
              size="sm"
              className="text-muted-foreground"
              onClick={handleLogout}
              disabled={loggingOut}
            >
              <LogOut aria-hidden="true" />
              {loggingOut ? "退出中…" : "退出登录"}
            </Button>
          </div>
        </div>
      ) : null}

      {/* 左侧留出侧边栏宽度（220px）再加 32px 内边距 */}
      <main className="px-4 py-6 lg:py-8 lg:pr-8 lg:pl-[252px]">
        <div className="mx-auto w-full max-w-5xl">{children}</div>
      </main>
    </div>
  );
}
