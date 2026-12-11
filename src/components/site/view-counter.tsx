"use client";

import * as React from "react";

/** 文章浏览量：页面加载后通知服务端计数，再显示最新值 */
export function ViewCounter({ slug, initial }: { slug: string; initial: number }) {
  const [views, setViews] = React.useState(initial);

  React.useEffect(() => {
    let cancelled = false;
    fetch(`/api/v1/posts/${encodeURIComponent(slug)}/view`, { method: "POST" })
      .then((response) => response.json())
      .then((json: { data?: { views?: number } }) => {
        if (!cancelled && typeof json.data?.views === "number") {
          setViews(json.data.views);
        }
      })
      .catch(() => {
        // 统计失败不影响阅读
      });
    return () => {
      cancelled = true;
    };
  }, [slug]);

  return <span className="tabular-nums">{views}</span>;
}
