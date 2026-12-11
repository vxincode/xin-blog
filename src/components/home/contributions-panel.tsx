import { getContributions } from "@/server/services/contributions";
import { ContributionsGraph } from "./contributions-graph";

function formatDay(value: string): string {
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${value}T00:00:00Z`));
}

/** 贡献热力图：配置了 GitHub 用户名就用 GitHub 数据，否则用本站发文记录 */
export async function ContributionsPanel({ githubUsername }: { githubUsername: string }) {
  const { days, total, source } = await getContributions(githubUsername);
  if (days.length === 0) return null;

  const data = days.map((day) => ({
    date: day.date,
    count: day.count ?? (day.level > 0 ? 1 : 0),
    level: day.level,
  }));
  const from = formatDay(days[0]!.date);
  const to = formatDay(days[days.length - 1]!.date);
  const title = source === "github" ? "GitHub Contributions" : "Activity";

  const caption = (
    <figcaption className="text-pretty tabular-nums">
      <span className="mr-2 tracking-wide text-muted-foreground/80">Fig. 2.</span>
      {new Intl.NumberFormat("en-US").format(total)} contributions, {from} – {to}. Source:{" "}
      {source === "github" ? (
        <a
          className="link-underline"
          href={`https://github.com/${encodeURIComponent(githubUsername.trim())}`}
          target="_blank"
          rel="noopener noreferrer"
        >
          GitHub
        </a>
      ) : (
        "this site"
      )}
      .
    </figcaption>
  );

  return (
    <section
      data-slot="panel"
      className="screen-line-top screen-line-bottom border-x screen-line-bottom-border screen-line-top-border"
    >
      <h2 className="sr-only">{source === "github" ? "GitHub contributions" : "Activity"}</h2>
      <figure>
        <ContributionsGraph data={data} title={title} caption={caption} />
      </figure>
    </section>
  );
}
