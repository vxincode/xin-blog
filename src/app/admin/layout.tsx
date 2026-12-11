import type { Metadata } from "next";

/** 后台不需要被搜索引擎收录 */
export const metadata: Metadata = {
  title: {
    default: "后台管理",
    template: "%s · 后台管理",
  },
  robots: {
    index: false,
    follow: false,
    nocache: true,
  },
};

export default function AdminRootLayout({ children }: { children: React.ReactNode }) {
  return <div className="min-h-dvh bg-background">{children}</div>;
}
