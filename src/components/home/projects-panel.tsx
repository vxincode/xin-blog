"use client";

import { Box, Download, Link2, Star } from "lucide-react";
import * as React from "react";
import type { ChevronsUpDownIconHandle } from "@/components/chevrons-up-down-icon";
import { ChevronsUpDownIcon } from "@/components/chevrons-up-down-icon";
import { cn } from "@/lib/utils";
import type { ProjectItem } from "@/server/db/schema";
import { InlineText } from "./inline-text";
import { IconTile, Panel } from "./panel";

function ProjectRow({ project }: { project: ProjectItem }) {
  const [open, setOpen] = React.useState(false);
  const chevronsRef = React.useRef<ChevronsUpDownIconHandle>(null);

  React.useEffect(() => {
    const controls = chevronsRef.current;
    if (!controls) return;
    if (open) controls.startAnimation();
    else controls.stopAnimation();
  }, [open]);

  // 鼠标位置交给 CSS 变量，驱动卡片上的柔光
  const onPointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;
    event.currentTarget.style.setProperty(
      "--pointer-x",
      String(((event.clientX - rect.left) / rect.width) * 2 - 1),
    );
    event.currentTarget.style.setProperty(
      "--pointer-y",
      String(((event.clientY - rect.top) / rect.height) * 2 - 1),
    );
  };

  return (
    <div>
      <div
        data-slot="glow-card"
        onPointerMove={onPointerMove}
        className="group relative flex items-center overflow-hidden hover:bg-accent-muted"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
          style={{
            background:
              "radial-gradient(260px circle at calc(var(--pointer-x, -10) * 50% + 50%) calc(var(--pointer-y, -10) * 50% + 50%), color-mix(in oklab, var(--foreground) 7%, transparent), transparent 70%)",
          }}
        />

        <IconTile className="mx-4">
          <Box />
        </IconTile>

        <div className="flex min-w-0 flex-1 items-center gap-2 border-l border-dashed border-line p-4">
          <div className="min-w-0 flex-1">
            <h3 className="mb-1 leading-snug font-medium text-balance">
              <button
                type="button"
                onClick={() => setOpen((value) => !value)}
                aria-expanded={open}
                className="text-left outline-none"
              >
                <span className="absolute inset-0" />
                {project.name}
              </button>
            </h3>
            <p className="text-sm/relaxed text-pretty text-muted-foreground">{project.description}</p>
          </div>

          {project.metric ? (
            <span
              title={project.metric.label}
              className="relative flex shrink-0 items-center gap-1 text-sm text-muted-foreground"
            >
              {project.metric.icon === "download" ? (
                <Download className="size-3.5" />
              ) : (
                <Star className="size-3.5" />
              )}
              <span className="tabular-nums">{project.metric.value}</span>
              <span className="sr-only">{project.metric.label}</span>
            </span>
          ) : null}

          {project.url ? (
            <a
              href={project.url}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Open project"
              title="Open project"
              className="relative flex size-6 shrink-0 items-center justify-center text-muted-foreground after:absolute after:-inset-2 hover:text-foreground"
            >
              <Link2 className="size-4" />
            </a>
          ) : null}

          <div className="shrink-0 text-muted-foreground">
            <ChevronsUpDownIcon ref={chevronsRef} duration={0.2} className="size-4" />
          </div>
        </div>
      </div>

      {open ? (
        <div className="overflow-hidden">
          <div className="space-y-4 border-t border-line p-4">
            {project.detail.length > 0 ? (
              <div className="typeset typeset-description">
                {project.detail.map((paragraph, index) => (
                  <p key={index}>
                    <InlineText text={paragraph} />
                  </p>
                ))}
              </div>
            ) : null}

            {project.links.length > 0 ? (
              <p className="typeset typeset-description">
                {project.links.map((link, index) => (
                  <React.Fragment key={`${link.label}-${index}`}>
                    {index > 0 ? " · " : null}
                    <a href={link.href} target="_blank" rel="noopener noreferrer">
                      {link.label}
                    </a>
                  </React.Fragment>
                ))}
              </p>
            ) : null}

            {project.tags.length > 0 ? (
              <ul className="flex flex-wrap gap-1.5">
                {project.tags.map((tag) => (
                  <li key={tag} className="flex">
                    <span data-slot="tag" className="tag-chip">
                      {tag}
                    </span>
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  );
}

/** Projects：可展开的项目列表 */
export function ProjectsPanel({ projects }: { projects: ProjectItem[] }) {
  if (projects.length === 0) return null;

  return (
    <Panel id="projects" title="Projects" count={projects.length}>
      <div className="grid w-full grid-cols-1 gap-4">
        <ul>
          {projects.map((project, index) => (
            <li key={`${project.name}-${index}`} className="border-b border-line last:border-b-0">
              <ProjectRow project={project} />
            </li>
          ))}
        </ul>
      </div>
    </Panel>
  );
}
