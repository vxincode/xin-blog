import type { Metadata } from "next";
import type { Link } from "@/server/db/schema";
import { LinkApplyForm } from "@/components/site/link-apply-form";
import { LinkCard } from "@/components/site/link-card";
import { PageHeading, SectionHeader } from "@/components/site/section";
import { listLinks } from "@/server/services/links";
import { getProfile } from "@/server/services/settings";

export const metadata: Metadata = {
  title: "友链",
  description: "朋友们的网站。",
};

function groupLinks(links: Link[]): Array<[string, Link[]]> {
  const groups = new Map<string, Link[]>();
  for (const link of links) {
    const name = link.category || "友链";
    const list = groups.get(name) ?? [];
    list.push(link);
    groups.set(name, list);
  }
  return [...groups.entries()];
}

export default async function LinksPage() {
  const [links, profile] = await Promise.all([listLinks("approved"), getProfile()]);
  const groups = groupLinks(links);

  return (
    <div className="mx-auto md:max-w-3xl">
      <PageHeading label="友链" title="朋友们" description={profile.linksIntro} />

      {groups.map(([name, items]) => (
        <section key={name} className="screen-line-bottom border-x">
          <SectionHeader title={name} count={items.length} />
          <div className="grid sm:grid-cols-2">
            {items.map((link, index) => (
              <div
                key={link.id}
                className="border-b border-line last:border-b-0 sm:odd:border-r sm:odd:border-line"
              >
                <LinkCard link={link} />
              </div>
            ))}
          </div>
        </section>
      ))}

      {links.length === 0 ? (
        <section className="screen-line-bottom border-x px-4 py-12 text-center text-sm text-muted-foreground">
          还没有友链
        </section>
      ) : null}

      <section className="border-x">
        <SectionHeader title="申请友链" />
        <div className="px-4 py-6">
          <p className="mb-4 text-sm/relaxed text-muted-foreground">{profile.linksApplyHint}</p>
          <LinkApplyForm />
        </div>
      </section>
    </div>
  );
}
