import type { Metadata } from "next";
import Link from "next/link";
import { AiSummaryPanel } from "@/components/admin/ai-summary-panel";
import { PageHeader } from "@/components/admin/page-header";
import { PostForm } from "@/components/admin/post-form";
import { Button } from "@/components/ui/button";
import { getAiSettings } from "@/server/services/ai";
import { listCategories } from "@/server/services/categories";
import { getPostById } from "@/server/services/posts";

export const metadata: Metadata = {
  title: "编辑文章",
};

export default async function EditPostPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const postId = Number(id);
  const post = Number.isFinite(postId) ? await getPostById(postId).catch(() => null) : null;

  if (!post) {
    return (
      <div className="flex flex-col gap-4">
        <PageHeader title="文章不存在" description="这篇文章可能已经被删除。" />
        <Button asChild variant="outline" className="w-fit">
          <Link href="/admin/posts">返回文章列表</Link>
        </Button>
      </div>
    );
  }

  const [categories, ai] = await Promise.all([listCategories(), getAiSettings()]);

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="编辑文章"
        description={post.title}
        action={
          post.status === "published" ? (
            <Button asChild variant="outline">
              <Link href={`/blog/${post.slug}`} target="_blank" rel="noreferrer">
                查看
              </Link>
            </Button>
          ) : null
        }
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <PostForm post={post} categories={categories} />
        </div>
        <div className="lg:sticky lg:top-6 lg:self-start">
          <AiSummaryPanel
            enabled={ai.enabled}
            postId={post.id}
            summary={post.aiSummary}
            model={post.aiSummaryModel}
            generatedAt={post.aiSummaryAt ? post.aiSummaryAt.toISOString() : null}
          />
        </div>
      </div>
    </div>
  );
}
