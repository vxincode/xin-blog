"use client";

import { ArrowRight, Clock, Mail, MapPin } from "lucide-react";
import * as React from "react";
import { CopyButton } from "@/components/copy-button";
import { IconTile } from "@/components/home/panel";
import { ShimmeringText } from "@/components/shimmering-text";
import {
  SlideToUnlock,
  SlideToUnlockHandle,
  SlideToUnlockText,
  SlideToUnlockTrack,
} from "@/components/slide-to-unlock";

function offsetMinutes(date: Date, timeZone: string): number {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-US", {
      timeZone,
      hour12: false,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    })
      .formatToParts(date)
      .map((part) => [part.type, part.value]),
  );
  const asUtc = Date.UTC(
    Number(parts.year),
    Number(parts.month) - 1,
    Number(parts.day),
    Number(parts.hour) % 24,
    Number(parts.minute),
    Number(parts.second),
  );
  return Math.round((asUtc - date.getTime()) / 60000);
}

/** 站点所在时区的当前时间，以及与访问者时区的时差 */
function LocalTime({ timeZone, initial }: { timeZone: string; initial: string }) {
  const [time, setTime] = React.useState(initial);
  const [diff, setDiff] = React.useState<string | null>(null);

  React.useEffect(() => {
    const update = () => {
      const now = new Date();
      setTime(
        new Intl.DateTimeFormat("en-US", {
          timeZone,
          hour: "numeric",
          minute: "2-digit",
          hour12: true,
        }).format(now),
      );
      const hours = Math.round((offsetMinutes(now, timeZone) + now.getTimezoneOffset()) / 60);
      setDiff(hours === 0 ? "same time" : `${hours > 0 ? "+" : "−"}${Math.abs(hours)}h`);
    };
    update();
    const timer = setInterval(update, 30_000);
    return () => clearInterval(timer);
  }, [timeZone]);

  return (
    <p className="text-balance">
      <span>{time}</span>
      <span className="text-muted-foreground">{diff === null ? "" : ` // ${diff}`}</span>
    </p>
  );
}

/** 邮箱：滑动（或键盘回车）才显示，避免爬虫抓取；显示后可一键复制 */
function EmailReveal({ value }: { value: string }) {
  const [revealed, setRevealed] = React.useState(false);

  if (revealed) {
    return (
      <div className="flex w-full max-w-56 items-center rounded-xl bg-muted p-1 shadow-inner inset-ring-1 inset-ring-foreground/10">
        <div className="flex h-9 min-w-0 flex-1 items-center gap-1.5 rounded-lg border border-dashed border-line bg-background pr-1 pl-3">
          <a
            href={`mailto:${value}`}
            className="min-w-0 flex-1 truncate font-mono text-sm hover:underline"
          >
            {value}
          </a>
          <CopyButton
            text={value}
            variant="ghost"
            size="icon"
            aria-label="复制邮箱"
            className="size-7"
          />
        </div>
      </div>
    );
  }

  return (
    <SlideToUnlock
      handleWidth={36}
      onUnlock={() => setRevealed(true)}
      className="w-full max-w-56"
    >
      <SlideToUnlockTrack className="h-9 rounded-lg border border-dashed border-line bg-background">
        <SlideToUnlockText className="text-sm font-normal">
          {({ isDragging }) => (
            <ShimmeringText text="滑动显示邮箱" duration={1.5} isStopped={isDragging} />
          )}
        </SlideToUnlockText>
        <SlideToUnlockHandle
          className="h-9"
          role="button"
          tabIndex={0}
          aria-label="显示邮箱"
          onKeyDown={(event) => {
            if (event.key === "Enter" || event.key === " ") {
              event.preventDefault();
              setRevealed(true);
            }
          }}
        >
          <ArrowRight className="size-4" />
        </SlideToUnlockHandle>
      </SlideToUnlockTrack>
    </SlideToUnlock>
  );
}

function IntroItem({ icon, children }: { icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="flex items-center gap-4 font-mono text-sm">
      <IconTile>{icon}</IconTile>
      {children}
    </div>
  );
}

/** 信息栏：所在地、当前时间、邮箱 */
export function OverviewPanel({
  location,
  email,
  timeZone,
  initialTime,
}: {
  location: string;
  email: string;
  timeZone: string;
  initialTime: string;
}) {
  return (
    <section
      data-slot="panel"
      className="screen-line-top screen-line-bottom border-x screen-line-bottom-border screen-line-bottom-none screen-line-top-none"
    >
      <h2 className="sr-only">Overview</h2>
      <div data-slot="panel-body" className="relative grid gap-x-4 gap-y-2.5 p-4 sm:grid-cols-2">
        {location ? (
          <IntroItem icon={<MapPin />}>
            <p className="text-balance">
              <a
                className="link"
                href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(location)}`}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`Location: ${location}`}
              >
                {location}
              </a>
            </p>
          </IntroItem>
        ) : null}

        <IntroItem icon={<Clock />}>
          <LocalTime timeZone={timeZone} initial={initialTime} />
        </IntroItem>

        {email ? (
          <IntroItem icon={<Mail />}>
            <EmailReveal value={email} />
          </IntroItem>
        ) : null}

        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-1/2 -z-1 w-px -translate-x-2.25 border-r border-dashed border-line max-sm:hidden"
        />
      </div>
    </section>
  );
}
