import { ArrowLeft, ArrowRight } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ShareMenu } from "@/components/share-menu";
import { AiSummary } from "@/components/site/ai-summary";
import { CopyPage } from "@/components/site/copy-page";
import { MessageForm } from "@/components/site/message-form";
import { MessageList } from "@/components/site/message-list";
import { PostGrid } from "@/components/site/post-grid";
import { SectionHeader } from "@/components/site/section";
import { Toc } from "@/components/site/toc";
import { ViewCounter } from "@/components/site/view-counter";
import { TOCMinimap } from "@/components/toc-minimap";
import { formatDateLong, safeDecode } from "@/lib/utils";
import { getAiSettings } from "@/server/services/ai";
import { listMessages } from "@/server/services/messages";
import {
  getAdjacentPosts,
  getPostBySlug,
  getRelatedPosts,
} from "@/server/services/posts";

interface PostParams {
  slug: string;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<PostParams>;
}): Promise<Metadata> {
  const { slug } = await params;
  const post = await getPostBySlug(safeDecode(slug));
  if (!post) return { title: "文章不存在" };

  return {
    title: post.title,
    description: post.excerpt,
    alternates: { canonical: `/blog/${post.slug}` },
    openGraph: {
      type: "article",
      title: post.title,
      description: post.excerpt,
      publishedTime: post.publishedAt?.toISOString(),
      modifiedTime: post.updatedAt.toISOString(),
      tags: post.tags.map((tag) => tag.name),
    },
  };
}

export default async function PostPage({ params }: { params: Promise<PostParams> }) {
  const { slug } = await params;
  const post = await getPostBySlug(safeDecode(slug));
  if (!post) notFound();

  const [{ prev, next }, related, comments, ai] = await Promise.all([
    getAdjacentPosts(post),
    getRelatedPosts(post),
    listMessages({ postId: post.id, status: "approved", page: 1, pageSize: 50 }),
    getAiSettings(),
  ]);

  return (
    <>
      {/* 页头与文章之间的留白：高 48px，左右有边框，与参考站一致 */}
      <div className="mx-auto h-12 border-x md:max-w-3xl" />

      <article className="relative mx-auto md:max-w-3xl">
        <div className="screen-line-bottom h-px" />

        {/* 顶部操作栏 */}
        <div className="screen-line-bottom flex items-center justify-between gap-2 border-x px-4 py-2">
          <Link
            href="/blog"
            className="flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
          >
            <ArrowLeft className="size-4" />
            文章
          </Link>
          <div className="flex items-center gap-1">
            <CopyPage markdownUrl={`/blog/${post.slug}.md`} />
            <ShareMenu title={post.title} url={`/blog/${post.slug}`} />
            {prev ? (
              <Link
                href={`/blog/${prev.slug}`}
                aria-label={`上一篇：${prev.title}`}
                title={`上一篇：${prev.title}`}
                className="flex size-8 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
              >
                <ArrowLeft className="size-4" />
              </Link>
            ) : null}
            {next ? (
              <Link
                href={`/blog/${next.slug}`}
                aria-label={`下一篇：${next.title}`}
                title={`下一篇：${next.title}`}
                className="flex size-8 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
              >
                <ArrowRight className="size-4" />
              </Link>
            ) : null}
          </div>
        </div>

        {/* 标题与元信息 */}
        <header className="screen-line-bottom border-x px-4 py-6">
          <h1 className="font-heading text-3xl font-medium tracking-tight text-balance sm:text-4xl">
            {post.title}
          </h1>
          <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-xs text-muted-foreground">
            <time dateTime={(post.publishedAt ?? post.createdAt).toISOString()}>
              {formatDateLong(post.publishedAt ?? post.createdAt)}
            </time>
            {post.category ? (
              <Link
                href={`/blog?category=${encodeURIComponent(post.category.slug)}`}
                className="transition-colors hover:text-foreground"
              >
                {post.category.name}
              </Link>
            ) : null}
            <span>{post.readingTime} 分钟阅读</span>
            <span>
              <ViewCounter slug={post.slug} initial={post.views} /> 次阅读
            </span>
            <span>{post.wordCount} 字</span>
          </div>
        </header>

        {/* AI 摘要（后台关闭后不显示） */}
        {ai.enabled && post.aiSummary ? (
          <div className="border-x">
            <AiSummary
              summary={post.aiSummary}
              model={post.aiSummaryModel}
              generatedAt={post.aiSummaryAt}
            />
          </div>
        ) : null}

        {/* 正文 */}
        <div className="screen-line-bottom border-x px-4 py-6">
          {post.toc.length > 0 ? (
            <details className="mb-4 rounded-md border px-3 py-2 xl:hidden">
              <summary className="cursor-pointer text-sm font-medium">目录</summary>
              <Toc items={post.toc} className="mt-2" />
            </details>
          ) : null}
          <div className="typeset" dangerouslySetInnerHTML={{ __html: post.contentHtml }} />
        </div>

        {/* 侧边目录：位于正文列右侧 */}
        {post.toc.length > 0 ? (
          <aside className="hidden xl:absolute xl:inset-y-0 xl:right-[-190px] xl:block xl:w-[150px]">
            <div className="sticky top-24">
              <TOCMinimap
                items={post.toc.map((item) => ({
                  title: item.text,
                  url: `#${item.id}`,
                  depth: item.level,
                }))}
              />
            </div>
          </aside>
        ) : null}

        {/* 标签 */}
        <footer className="screen-line-bottom flex flex-wrap items-center justify-between gap-3 border-x px-4 py-4">
          <div className="flex flex-wrap gap-1.5">
            {post.tags.map((tag) => (
              <Link
                key={tag.id}
                href={`/blog?tag=${encodeURIComponent(tag.slug)}`}
                className="tag-chip transition-colors hover:text-foreground"
              >
                #{tag.name}
              </Link>
            ))}
          </div>
        </footer>

        {/* 上下篇 */}
        <nav aria-label="上下篇" className="screen-line-bottom grid border-x sm:grid-cols-2">
          {prev ? (
            <Link
              href={`/blog/${prev.slug}`}
              className="flex flex-col gap-1 p-4 transition-colors hover:bg-accent-muted sm:border-r sm:border-line"
            >
              <span className="font-mono text-xs text-muted-foreground">← 上一篇</span>
              <span className="font-medium text-balance">{prev.title}</span>
            </Link>
          ) : (
            <div className="p-4 text-sm text-muted-foreground sm:border-r sm:border-line">
              已经是第一篇
            </div>
          )}
          {next ? (
            <Link
              href={`/blog/${next.slug}`}
              className="flex flex-col gap-1 p-4 text-right transition-colors hover:bg-accent-muted"
            >
              <span className="font-mono text-xs text-muted-foreground">下一篇 →</span>
              <span className="font-medium text-balance">{next.title}</span>
            </Link>
          ) : (
            <div className="p-4 text-right text-sm text-muted-foreground">已经是最后一篇</div>
          )}
        </nav>

        {/* 相关文章 */}
        {related.length > 0 ? (
          <section className="screen-line-bottom border-x">
            <SectionHeader title="相关文章" />
            <PostGrid posts={related} />
          </section>
        ) : null}

        {/* 评论 */}
        <section className="border-x">
          <SectionHeader title="评论" count={comments.total} />
          <div className="screen-line-bottom px-4 py-5">
            <MessageForm postId={post.id} title="写评论" />
          </div>
          <MessageList messages={comments.items} emptyText="还没有评论，来说两句吧" />
        </section>
      </article>
    </>
  );
}
