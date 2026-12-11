import type { Metadata } from "next";
import { MomentsManager } from "@/components/admin/moments-manager";
import { PageHeader } from "@/components/admin/page-header";
import { Pagination } from "@/components/site/pagination";
import { listMoments } from "@/server/services/moments";

export const metadata: Metadata = {
  title: "说说",
};

const PAGE_SIZE = 20;

export default async function AdminMomentsPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
}) {
  const params = await searchParams;
  const page = Math.max(1, Number(params.page) || 1);

  const { items, total, pageSize } = await listMoments({ page, pageSize: PAGE_SIZE });
  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="说说" description={`共 ${total} 条说说。`} />
      <MomentsManager moments={items} />
      <Pagination page={page} totalPages={totalPages} baseUrl="/admin/moments" />
    </div>
  );
}
