import type { Metadata } from "next";
import { CategoriesManager } from "@/components/admin/categories-manager";
import { PageHeader } from "@/components/admin/page-header";
import { listCategories } from "@/server/services/categories";

export const metadata: Metadata = {
  title: "分类",
};

export default async function AdminCategoriesPage() {
  const categories = await listCategories();

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="分类" description={`共 ${categories.length} 个分类，用于给文章归类。`} />
      <CategoriesManager categories={categories} />
    </div>
  );
}
