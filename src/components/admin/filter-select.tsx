"use client";

import { useRouter } from "next/navigation";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const ALL = "__all__";

export interface FilterSelectOption {
  value: string;
  label: string;
}

/** 下拉筛选：切换后跳转到新的查询串，并保留其它筛选条件 */
export function FilterSelect({
  baseUrl,
  param,
  value,
  options,
  allLabel = "全部",
  keep = {},
}: {
  baseUrl: string;
  param: string;
  value: string;
  options: FilterSelectOption[];
  allLabel?: string;
  keep?: Record<string, string | undefined>;
}) {
  const router = useRouter();

  return (
    <Select
      value={value || ALL}
      onValueChange={(next) => {
        const search = new URLSearchParams();
        for (const [key, item] of Object.entries(keep)) {
          if (item) search.set(key, item);
        }
        if (next && next !== ALL) search.set(param, next);
        const query = search.toString();
        router.push(query ? `${baseUrl}?${query}` : baseUrl);
      }}
    >
      <SelectTrigger className="w-full sm:w-44" aria-label={allLabel}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value={ALL}>{allLabel}</SelectItem>
        {options.map((option) => (
          <SelectItem key={option.value} value={option.value}>
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
