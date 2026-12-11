import type { Metadata } from "next";
import { MessageForm } from "@/components/site/message-form";
import { MessageList } from "@/components/site/message-list";
import { Pagination } from "@/components/site/pagination";
import { PageHeading } from "@/components/site/section";
import { MESSAGES_PAGE_SIZE } from "@/config/site";
import { listMessages } from "@/server/services/messages";
import { getProfile } from "@/server/services/settings";

export const metadata: Metadata = {
  title: "留言",
  description: "给我留言。",
};

export default async function GuestbookPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
}) {
  const { page: pageParam } = await searchParams;
  const page = Math.max(1, Number(pageParam) || 1);

  const [{ items, total, pageSize }, profile] = await Promise.all([
    listMessages({ postId: null, status: "approved", page, pageSize: MESSAGES_PAGE_SIZE }),
    getProfile(),
  ]);

  return (
    <div className="mx-auto md:max-w-3xl">
      <PageHeading label="留言" title="给我留言" description={profile.guestbookIntro} />

      <section className="screen-line-bottom border-x px-4 py-6">
        <MessageForm />
      </section>

      <section className="border-x">
        <MessageList messages={items} />
        <Pagination
          page={page}
          totalPages={Math.max(1, Math.ceil(total / pageSize))}
          baseUrl="/guestbook"
        />
      </section>
    </div>
  );
}
