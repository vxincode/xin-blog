import Link from "next/link";

export function SectionHeader({
  title,
  count,
  href,
  id,
}: {
  title: string;
  count?: number;
  href?: string;
  id?: string;
}) {
  return (
    <header data-slot="panel-header" className="screen-line-bottom px-4">
      <h2
        id={id}
        data-slot="panel-title"
        className="font-heading py-4 text-3xl font-medium tracking-tight text-balance"
      >
        {href ? (
          <Link href={href} className="transition-colors hover:text-muted-foreground">
            {title}
          </Link>
        ) : (
          title
        )}
        {count !== undefined ? (
          <sup className="relative top-[-0.75em] ml-1 text-sm font-medium tracking-normal text-muted-foreground">
            ({count})
          </sup>
        ) : null}
      </h2>
    </header>
  );
}

/** 「全部文章 →」样式的跳转按钮 */
export function MoreLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <div className="flex justify-center px-4 py-4">
      <Link
        href={href}
        className="inline-flex h-8 items-center gap-1.5 rounded-md border bg-muted px-3 text-sm font-medium transition-colors hover:bg-accent"
      >
        {children}
      </Link>
    </div>
  );
}

/** 页面顶部的小标签 + 大标题 */
export function PageHeading({
  label,
  title,
  description,
}: {
  label: string;
  title: string;
  description?: string;
}) {
  return (
    <header className="screen-line-bottom border-x px-4 py-6">
      <p className="text-sm text-muted-foreground">{label}</p>
      <h1 className="font-heading mt-1 text-3xl font-medium tracking-tight text-balance sm:text-4xl">
        {title}
      </h1>
      {description ? (
        <p className="mt-3 text-sm/relaxed text-muted-foreground">{description}</p>
      ) : null}
    </header>
  );
}
