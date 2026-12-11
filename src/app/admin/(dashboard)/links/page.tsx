import type { Metadata } from "next";
import { FilterChips } from "@/components/admin/filter-chips";
import { LinksManager } from "@/components/admin/links-manager";
import { PageHeader } from "@/components/admin/page-header";
import { listLinks } from "@/server/services/links";

export const metadata: Metadata = {
  title: "友链",
};

export default async function AdminLinksPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const params = await searchParams;
  const status =
    params.status === "pending" || params.status === "approved" || params.status === "rejected"
      ? params.status
      : "all";

  const links = await listLinks(status);

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="友链" description={`共 ${links.length} 条友链。`} />

      <div className="rounded-lg border bg-card p-4">
        <FilterChips
          baseUrl="/admin/links"
          param="status"
          value={status}
          options={[
            { value: "all", label: "全部" },
            { value: "pending", label: "待审核" },
            { value: "approved", label: "已通过" },
            { value: "rejected", label: "已拒绝" },
          ]}
        />
      </div>

      <LinksManager links={links} />
    </div>
  );
}
