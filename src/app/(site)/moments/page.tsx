import type { Metadata } from "next";
import { MomentCard } from "@/components/site/moment-card";
import { Pagination } from "@/components/site/pagination";
import { PageHeading } from "@/components/site/section";
import { MOMENTS_PAGE_SIZE } from "@/config/site";
import { listMoments } from "@/server/services/moments";
import { getProfile } from "@/server/services/settings";

export const metadata: Metadata = {
  title: "Moments",
  description: "零碎的日常和想法。",
};

export default async function MomentsPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
}) {
  const { page: pageParam } = await searchParams;
  const page = Math.max(1, Number(pageParam) || 1);

  const [{ items, total, pageSize }, profile] = await Promise.all([
    listMoments({ page, pageSize: MOMENTS_PAGE_SIZE }),
    getProfile(),
  ]);

  return (
    <div className="mx-auto md:max-w-3xl">
      <PageHeading label="Moments" title="零碎的日常和想法。" />

      <section className="border-x">
        {items.map((moment) => (
          <div key={moment.id} className="screen-line-bottom last:screen-line-bottom-none">
            <MomentCard
              moment={moment}
              author={profile.name}
              avatar={profile.avatar}
            />
          </div>
        ))}
        {items.length === 0 ? (
          <p className="px-4 py-12 text-center text-sm text-muted-foreground">还没有说说</p>
        ) : null}
        <Pagination
          page={page}
          totalPages={Math.max(1, Math.ceil(total / pageSize))}
          baseUrl="/moments"
        />
      </section>
    </div>
  );
}
