import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { formatDateEn } from "@/lib/utils";
import type { PostSummary } from "@/server/services/posts";
import { Panel } from "./panel";

/** Blog：两列文章网格 + All posts 按钮 */
export function BlogPanel({ posts, total }: { posts: PostSummary[]; total: number }) {
  return (
    <Panel id="blog" title="Blog" count={total}>
      <div className="relative py-4">
        {/* 两列之间的竖线 */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-1 grid grid-cols-1 gap-4 max-sm:hidden sm:grid-cols-2"
        >
          <div className="border-r border-line" />
          <div className="border-l border-line" />
        </div>

        {posts.length === 0 ? (
          <p className="px-4 py-8 text-center text-sm text-muted-foreground">No posts yet.</p>
        ) : (
          <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {posts.map((post) => {
              const date = post.publishedAt ?? post.createdAt;
              return (
                <li
                  key={post.id}
                  className="max-sm:screen-line-top max-sm:screen-line-bottom sm:nth-[2n+1]:screen-line-top sm:nth-[2n+1]:screen-line-bottom"
                >
                  <div className="group/post relative flex h-full flex-col gap-2 p-2 transition-colors ease-out hover:bg-accent">
                    <div className="flex flex-col gap-1 p-2">
                      <h3 className="text-lg/snug font-medium text-balance">
                        <Link href={`/blog/${post.slug}`}>
                          <span className="absolute inset-0" />
                          {post.title}
                        </Link>
                      </h3>
                      <dl>
                        <dt className="sr-only">Published on</dt>
                        <dd className="text-sm text-muted-foreground">
                          <time dateTime={date.toISOString()}>{formatDateEn(date)}</time>
                        </dd>
                      </dl>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <div className="screen-line-top flex justify-center py-4">
        <Link
          href="/blog"
          className="inline-flex h-8 items-center gap-1.5 rounded-md border bg-muted px-3 text-sm font-medium transition-colors hover:bg-accent"
        >
          All posts
          <ArrowRight className="size-4" />
        </Link>
      </div>
    </Panel>
  );
}
