import Link from "next/link";
import { cn } from "@/lib/utils";

function buildHref(
  baseUrl: string,
  params: Record<string, string | undefined>,
  page: number,
): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value) search.set(key, value);
  }
  if (page > 1) search.set("page", String(page));
  const query = search.toString();
  return query ? `${baseUrl}?${query}` : baseUrl;
}

/** 生成页码序列：1 … 4 5 6 … 12 */
function pageNumbers(page: number, totalPages: number): Array<number | "gap"> {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, index) => index + 1);
  }
  const pages = new Set<number>([1, totalPages, page, page - 1, page + 1]);
  const sorted = [...pages].filter((value) => value >= 1 && value <= totalPages).sort((a, b) => a - b);
  const result: Array<number | "gap"> = [];
  for (const [index, value] of sorted.entries()) {
    if (index > 0 && value - sorted[index - 1]! > 1) result.push("gap");
    result.push(value);
  }
  return result;
}

export function Pagination({
  page,
  totalPages,
  baseUrl,
  params = {},
}: {
  page: number;
  totalPages: number;
  baseUrl: string;
  params?: Record<string, string | undefined>;
}) {
  if (totalPages <= 1) return null;

  const linkClass =
    "inline-flex h-8 min-w-8 items-center justify-center rounded-md border bg-muted px-2.5 text-sm font-medium transition-colors hover:bg-accent";
  const disabledClass = "inline-flex h-8 items-center rounded-md border px-2.5 text-sm text-muted-foreground opacity-50";

  return (
    <nav aria-label="分页" className="flex flex-wrap items-center justify-center gap-1.5 px-4 py-5">
      {page > 1 ? (
        <Link href={buildHref(baseUrl, params, page - 1)} className={linkClass} rel="prev">
          上一页
        </Link>
      ) : (
        <span className={disabledClass}>上一页</span>
      )}

      {pageNumbers(page, totalPages).map((item, index) =>
        item === "gap" ? (
          <span key={`gap-${index}`} className="px-1 text-sm text-muted-foreground">
            …
          </span>
        ) : (
          <Link
            key={item}
            href={buildHref(baseUrl, params, item)}
            aria-current={item === page ? "page" : undefined}
            className={cn(
              linkClass,
              item === page && "border-primary bg-primary text-primary-foreground hover:bg-primary/90",
            )}
          >
            {item}
          </Link>
        ),
      )}

      {page < totalPages ? (
        <Link href={buildHref(baseUrl, params, page + 1)} className={linkClass} rel="next">
          下一页
        </Link>
      ) : (
        <span className={disabledClass}>下一页</span>
      )}
    </nav>
  );
}
