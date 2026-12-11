import { AboutPanel } from "@/components/home/about-panel";
import { BlogPanel } from "@/components/home/blog-panel";
import { ContributionsPanel } from "@/components/home/contributions-panel";
import { EducationPanel } from "@/components/home/education-panel";
import { OverviewPanel } from "@/components/home/overview-panel";
import { StripeDivider } from "@/components/home/panel";
import { ProjectsPanel } from "@/components/home/projects-panel";
import { SocialPanel } from "@/components/home/social-panel";
import { StackPanel } from "@/components/home/stack-panel";
import { Hero } from "@/components/site/hero";
import { siteConfig } from "@/config/site";
import { listPosts } from "@/server/services/posts";
import { getProfile } from "@/server/services/settings";

export default async function HomePage() {
  const [profile, posts] = await Promise.all([
    getProfile(),
    listPosts({ page: 1, pageSize: 6, pinnedFirst: true }),
  ]);

  const initialTime = new Intl.DateTimeFormat("en-US", {
    timeZone: siteConfig.timezone,
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  }).format(new Date());

  return (
    <div className="mx-auto md:max-w-3xl">
      <Hero profile={profile} />

      <StripeDivider />
      <SocialPanel socials={profile.socials} />
      <OverviewPanel
        location={profile.location}
        email={profile.email}
        timeZone={siteConfig.timezone}
        initialTime={initialTime}
      />
      <ContributionsPanel githubUsername={profile.githubUsername} />

      <StripeDivider />
      <AboutPanel intro={profile.intro} />

      <StripeDivider />
      <BlogPanel posts={posts.items} total={posts.total} />

      <StripeDivider />
      <StackPanel stack={profile.stack} />

      {profile.education.length > 0 ? (
        <>
          <StripeDivider />
          <StripeDivider />
          <EducationPanel education={profile.education} />
          <StripeDivider />
        </>
      ) : null}

      {profile.projects.length > 0 ? (
        <>
          <StripeDivider />
          <ProjectsPanel projects={profile.projects} />
        </>
      ) : null}

      <StripeDivider />
      <StripeDivider />
      <StripeDivider />
    </div>
  );
}
