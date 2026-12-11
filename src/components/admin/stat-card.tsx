import Link from "next/link";
import { cn } from "@/lib/utils";

export function StatCard({
  label,
  value,
  hint,
  href,
  icon,
}: {
  label: string;
  value: number | string;
  hint?: string;
  href?: string;
  icon?: React.ReactNode;
}) {
  const content = (
    <>
      <div className="flex items-center justify-between gap-2">
        <span className="font-mono text-xs text-muted-foreground">{label}</span>
        {icon ? <span className="text-muted-foreground">{icon}</span> : null}
      </div>
      <p className="mt-2 font-heading text-2xl font-medium tabular-nums">{value}</p>
      {hint ? <p className="mt-1 font-mono text-xs text-muted-foreground">{hint}</p> : null}
    </>
  );

  const className =
    "block rounded-lg border bg-card p-4 transition-colors hover:bg-accent-muted";

  if (href) {
    return (
      <Link
        href={href}
        className={cn(
          className,
          "focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
        )}
      >
        {content}
      </Link>
    );
  }

  return <div className={className}>{content}</div>;
}
