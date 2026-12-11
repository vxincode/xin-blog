import Link from "next/link";
import { cn, formatDate } from "@/lib/utils";
import type { PostSummary } from "@/server/services/posts";

export function PostGrid({ posts, emptyText = "还没有文章" }: { posts: PostSummary[]; emptyText?: string }) {
  if (posts.length === 0) {
    return <p className="px-4 py-12 text-center text-sm text-muted-foreground">{emptyText}</p>;
  }

  return (
    <div className="grid sm:grid-cols-2">
      {posts.map((post, index) => (
        <Link
          key={post.id}
          href={`/blog/${post.slug}`}
          className={cn(
            "group relative flex flex-col border-b border-line p-4 transition-colors hover:bg-accent",
            index % 2 === 0 && "sm:border-r sm:border-line",
          )}
        >
          <h3 className="mb-1 leading-snug font-medium text-balance">
            {post.title}
          </h3>
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <time dateTime={(post.publishedAt ?? post.createdAt).toISOString()}>
              {formatDate(post.publishedAt ?? post.createdAt)}
            </time>
            {post.pinned ? <span className="font-mono text-xs">置顶</span> : null}
            {post.category ? (
              <span className="ml-auto shrink-0 font-mono text-xs">{post.category.name}</span>
            ) : null}
          </div>
        </Link>
      ))}
    </div>
  );
}
