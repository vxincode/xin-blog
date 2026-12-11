import type { Metadata, Viewport } from "next";
import { GeistMono } from "geist/font/mono";
import { GeistSans } from "geist/font/sans";
import "@fontsource-variable/caveat";
import { ThemeProvider } from "@/components/theme-provider";
import { Toaster } from "@/components/ui/sonner";
import { env } from "@/server/env";
import { getProfile } from "@/server/services/settings";
import "./globals.css";

// 所有页面都在请求时渲染：内容来自数据库，构建阶段不需要连接数据库
export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const profile = await getProfile();
  return {
    metadataBase: new URL(env.SITE_URL),
    title: {
      default: `${profile.name} – ${profile.tagline}`,
      template: `%s – ${profile.name}`,
    },
    description: profile.description,
    applicationName: profile.name,
    authors: [{ name: profile.name, url: env.SITE_URL }],
    alternates: {
      types: { "application/rss+xml": `${env.SITE_URL}/rss.xml` },
    },
    openGraph: {
      type: "website",
      siteName: profile.name,
      locale: "zh_CN",
      title: profile.name,
      description: profile.description,
    },
    twitter: {
      card: "summary_large_image",
      title: profile.name,
      description: profile.description,
    },
  };
}

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#09090b" },
  ],
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

/** 在首屏绘制前给 <html> 标记 macOS，用于切换快捷键提示（⌘ / Ctrl） */
const macScript = `try{if(/Mac|iPhone|iPad/.test(navigator.platform))document.documentElement.classList.add("os-macos")}catch(_){}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="zh-CN"
      suppressHydrationWarning
      className={`${GeistSans.variable} ${GeistMono.variable}`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: macScript }} />
      </head>
      <body className="min-h-dvh">
        <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
          {children}
          <Toaster />
        </ThemeProvider>
      </body>
    </html>
  );
}
