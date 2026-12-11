import { AtSign, BookOpen, Link2, Mail, Rss, Tv } from "lucide-react";
import type { SocialLink } from "@/server/db/schema";
import { cn } from "@/lib/utils";

/** GitHub 与 X 使用各自的品牌图标，其余用通用图标 */
function BrandIcon({ icon }: { icon: SocialLink["icon"] }) {
  if (icon === "github") {
    return (
      <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d="M12 0C5.37 0 0 5.372 0 11.997 0 17.3 3.438 21.795 8.205 23.38c.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.725-4.042-1.609-4.042-1.609C4.422 17.77 3.633 17.4 3.633 17.4c-1.087-.744.084-.73.084-.73 1.205.085 1.838 1.237 1.838 1.237 1.07 1.834 2.809 1.304 3.495.997.108-.775.417-1.304.76-1.604-2.665-.3-5.466-1.332-5.466-5.929 0-1.31.465-2.38 1.235-3.219-.135-.303-.54-1.523.105-3.175 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.4 3-.405 1.02.006 2.04.138 3 .404 2.28-1.551 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.608-2.805 5.623-5.475 5.918.42.36.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.284 0 .315.21.69.825.57C20.565 21.79 24 17.291 24 11.997 24 5.372 18.627 0 12 0" />
      </svg>
    );
  }
  if (icon === "twitter") {
    return (
      <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
      </svg>
    );
  }

  const LucideIcon = { mail: Mail, rss: Rss, bilibili: Tv, xiaohongshu: BookOpen, link: Link2 }[icon];
  const Icon = LucideIcon ?? AtSign;
  return <Icon aria-hidden="true" />;
}

export function SocialIcon({ icon, className }: { icon: SocialLink["icon"]; className?: string }) {
  return (
    <span className={cn("inline-flex size-4 [&>svg]:size-full", className)}>
      <BrandIcon icon={icon} />
    </span>
  );
}
