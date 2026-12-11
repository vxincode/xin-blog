import Link from "next/link";
import { cn } from "@/lib/utils";

export interface FilterChipOption {
  value: string;
  label: string;
}

/** 状态筛选：用链接实现，切换时会保留其它筛选条件 */
export function FilterChips({
  baseUrl,
  param,
  value,
  options,
  keep = {},
  omitValue = "all",
}: {
  baseUrl: string;
  param: string;
  value: string;
  options: FilterChipOption[];
  keep?: Record<string, string | undefined>;
  /** 该值对应的选项不会写入查询串（因为它就是默认值） */
  omitValue?: string;
}) {
  function hrefFor(next: string) {
    const search = new URLSearchParams();
    for (const [key, item] of Object.entries(keep)) {
      if (item) search.set(key, item);
    }
    if (next && next !== omitValue) search.set(param, next);
    const query = search.toString();
    return query ? `${baseUrl}?${query}` : baseUrl;
  }

  return (
    <div className="flex flex-wrap gap-1.5">
      {options.map((option) => (
        <Link
          key={option.value}
          href={hrefFor(option.value)}
          className={cn(
            "tag-chip transition-colors hover:text-foreground",
            value === option.value && "border-foreground text-foreground",
          )}
        >
          {option.label}
        </Link>
      ))}
    </div>
  );
}
