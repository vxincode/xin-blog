import { SiteFooter } from "@/components/site/site-footer";
import { SiteHeader } from "@/components/site/site-header";

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="group/layout relative isolate">
      <SiteHeader />
      <main className="max-w-screen overflow-x-clip px-2">{children}</main>
      <SiteFooter />

      {/* 固定在视口底部的渐隐遮罩：页面内容滚到底时柔和地融入背景 */}
      <div className="pointer-events-none fixed inset-x-0 bottom-0 z-50" aria-hidden="true">
        <div className="h-[var(--fade-bottom-height) bg-linear-to-b from-transparent to-background backdrop-blur-[1px] mask-linear-[to_top,var(--background)_25%,transparent]" />
        <div className="bg-background pb-[env(safe-area-inset-bottom,0)]" />
      </div>
    </div>
  );
}
