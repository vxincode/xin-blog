import type { Metadata } from "next";
import { PageHeader } from "@/components/admin/page-header";
import { PostForm } from "@/components/admin/post-form";
import { listCategories } from "@/server/services/categories";

export const metadata: Metadata = {
  title: "写文章",
};

export default async function NewPostPage() {
  const categories = await listCategories();

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="写文章" description="用 Markdown 写正文，可实时预览渲染效果。" />
      <PostForm categories={categories} />
    </div>
  );
}
