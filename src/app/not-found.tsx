import Link from "next/link";

export default function NotFound() {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-4 px-4 text-center">
      <p className="font-mono text-sm text-muted-foreground">404</p>
      <h1 className="font-heading text-3xl font-medium tracking-tight">这个页面不存在</h1>
      <p className="text-sm text-muted-foreground">链接可能已经失效，或者内容已经被移动。</p>
      <Link
        href="/"
        className="inline-flex h-8 items-center rounded-md border bg-muted px-3 text-sm font-medium transition-colors hover:bg-accent"
      >
        回到首页
      </Link>
    </div>
  );
}
