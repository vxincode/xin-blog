"use client";

import { parseISO, format } from "date-fns";
import type * as React from "react";
import type { Activity } from "@/components/contribution-graph";
import {
  ContributionGraph,
  ContributionGraphBlock,
  ContributionGraphCalendar,
  ContributionGraphFooter,
  ContributionGraphLegend,
} from "@/components/contribution-graph";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

/** 贡献热力图：日历方块 + 悬浮提示 + 图例，数据由服务端传入 */
export function ContributionsGraph({
  data,
  title,
  caption,
}: {
  data: Activity[];
  title: string;
  caption: React.ReactNode;
}) {
  return (
    <TooltipProvider delayDuration={0}>
      <ContributionGraph
        data={data}
        blockSize={12}
        blockMargin={2}
        blockRadius={0}
        fontSize={11}
        className="mx-auto gap-4 py-4"
        aria-label={`${title} Graph`}
      >
        <ContributionGraphCalendar title={title} className="px-4">
          {({ activity, dayIndex, weekIndex }) => (
            <Tooltip>
              <TooltipTrigger asChild>
                <g>
                  <ContributionGraphBlock
                    activity={activity}
                    dayIndex={dayIndex}
                    weekIndex={weekIndex}
                  />
                </g>
              </TooltipTrigger>
              <TooltipContent className="font-sans">
                <p>
                  {activity.count} contribution{activity.count === 1 ? "" : "s"} on{" "}
                  {format(parseISO(activity.date), "d MMM yyyy")}
                </p>
              </TooltipContent>
            </Tooltip>
          )}
        </ContributionGraphCalendar>

        <ContributionGraphFooter className="px-4 text-sm">
          {caption}
          <ContributionGraphLegend className="ml-auto" />
        </ContributionGraphFooter>
      </ContributionGraph>
    </TooltipProvider>
  );
}
