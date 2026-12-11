"use client";

import * as React from "react";
import { cn, initial } from "@/lib/utils";

/** 头像：图片加载失败时回退到首字母 */
export function Avatar({
  src,
  name,
  className,
}: {
  src?: string;
  name: string;
  className?: string;
}) {
  const [failed, setFailed] = React.useState(false);

  if (!src || failed) {
    return (
      <span
        aria-hidden="true"
        className={cn(
          "flex shrink-0 items-center justify-center rounded-full border bg-muted font-mono text-muted-foreground",
          className,
        )}
      >
        {initial(name)}
      </span>
    );
  }

  return (
    // 头像域名不固定，直接用 img
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt={name}
      loading="lazy"
      onError={() => setFailed(true)}
      className={cn("shrink-0 rounded-full border object-cover", className)}
    />
  );
}
