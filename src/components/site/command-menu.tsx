"use client";

import { Command } from "cmdk";
import { ArrowRight, FileText, Link2, MessageCircle, Search } from "lucide-react";
import { useRouter } from "next/navigation";
import * as React from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import type { SearchResults } from "@/server/services/search";
import type { NavItem } from "./nav-links";

const itemClass =
  "flex cursor-pointer items-center gap-2 rounded-sm px-2 py-2 text-sm outline-none select-none data-[selected=true]:bg-accent data-[selected=true]:text-accent-foreground";
const groupClass =
  "[&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:py-1.5 [&_[cmdk-group-heading]]:font-mono [&_[cmdk-group-heading]]:text-xs [&_[cmdk-group-heading]]:text-muted-foreground";

export function CommandMenu({ nav }: { nav: NavItem[] }) {
  const router = useRouter();
  const [open, setOpen] = React.useState(false);
  const [query, setQuery] = React.useState("");
  const [results, setResults] = React.useState<SearchResults | null>(null);
  const [loading, setLoading] = React.useState(false);

  React.useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key.toLowerCase() === "k" && (event.metaKey || event.ctrlKey)) {
        event.preventDefault();
        setOpen((value) => !value);
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, []);

  React.useEffect(() => {
    const keyword = query.trim();
    if (!keyword) {
      setResults(null);
      setLoading(false);
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const response = await fetch(`/api/v1/search?q=${encodeURIComponent(keyword)}`, {
          signal: controller.signal,
        });
        const json = (await response.json()) as { data?: SearchResults };
        setResults(json.data ?? null);
      } catch {
        // 请求被取消或失败时保持上一次结果
      } finally {
        setLoading(false);
      }
    }, 200);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query]);

  const go = (href: string) => {
    setOpen(false);
    setQuery("");
    router.push(href);
  };

  const hasResults =
    results &&
    (results.posts.length > 0 || results.moments.length > 0 || results.links.length > 0);

  return (
    <>
      <button
        type="button"
        data-slot="command-menu-trigger"
        onClick={() => setOpen(true)}
        aria-label="Search"
        className="flex h-8 items-center gap-1.5 rounded-md px-1.5 text-muted-foreground outline-none transition-colors select-none hover:bg-muted hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        <Search className="size-4" />
        <span className="text-sm font-medium sm:sr-only">Search…</span>
        <kbd className="hidden h-5 items-center gap-0.5 rounded-sm bg-black/5 px-1 font-sans text-sm/none text-muted-foreground shadow-[inset_0_0_1px] shadow-black/10 md:inline-flex dark:bg-white/10 dark:shadow-white/20">
          <span className="kbd-mac">⌘</span>
          <span className="kbd-win">Ctrl</span>
          <span>K</span>
        </kbd>
      </button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent showClose={false} className="max-w-xl gap-0 overflow-hidden p-0">
          <DialogTitle className="sr-only">Search</DialogTitle>
          <DialogDescription className="sr-only">
            Search posts, moments and links, or jump to a page
          </DialogDescription>

          <Command shouldFilter={false} className="flex flex-col">
            <div className="flex items-center gap-2 border-b px-3" cmdk-input-wrapper="">
              <Search className="size-4 shrink-0 text-muted-foreground" />
              <Command.Input
                value={query}
                onValueChange={setQuery}
                placeholder="Search posts, moments, links…"
                className="h-11 w-full bg-transparent text-sm outline-none placeholder:text-muted-foreground"
              />
            </div>

            <Command.List className="max-h-80 overflow-y-auto p-1">
              <Command.Empty className="py-6 text-center text-sm text-muted-foreground">
                {loading ? "Searching…" : "No results found"}
              </Command.Empty>

              <Command.Group heading="Navigation" className={groupClass}>
                {nav.map((item) => (
                  <Command.Item
                    key={item.href}
                    value={`nav:${item.href}`}
                    onSelect={() => go(item.href)}
                    className={itemClass}
                  >
                    <ArrowRight className="size-4 text-muted-foreground" />
                    {item.label}
                  </Command.Item>
                ))}
              </Command.Group>

              {results?.posts.length ? (
                <Command.Group heading="Posts" className={groupClass}>
                  {results.posts.map((post) => (
                    <Command.Item
                      key={post.slug}
                      value={`post:${post.slug}`}
                      onSelect={() => go(`/blog/${post.slug}`)}
                      className={itemClass}
                    >
                      <FileText className="size-4 shrink-0 text-muted-foreground" />
                      <span className="truncate">{post.title}</span>
                      {post.categoryName ? (
                        <span className="ml-auto shrink-0 font-mono text-xs text-muted-foreground">
                          {post.categoryName}
                        </span>
                      ) : null}
                    </Command.Item>
                  ))}
                </Command.Group>
              ) : null}

              {results?.moments.length ? (
                <Command.Group heading="Moments" className={groupClass}>
                  {results.moments.map((moment) => (
                    <Command.Item
                      key={moment.id}
                      value={`moment:${moment.id}`}
                      onSelect={() => go(`/moments#moment-${moment.id}`)}
                      className={itemClass}
                    >
                      <MessageCircle className="size-4 shrink-0 text-muted-foreground" />
                      <span className="truncate">{moment.content}</span>
                    </Command.Item>
                  ))}
                </Command.Group>
              ) : null}

              {results?.links.length ? (
                <Command.Group heading="Links" className={groupClass}>
                  {results.links.map((link) => (
                    <Command.Item
                      key={link.url}
                      value={`link:${link.url}`}
                      onSelect={() => go("/links")}
                      className={itemClass}
                    >
                      <Link2 className="size-4 shrink-0 text-muted-foreground" />
                      <span className="truncate">{link.name}</span>
                    </Command.Item>
                  ))}
                </Command.Group>
              ) : null}

              {query.trim() && !loading && !hasResults ? (
                <div className="px-2 py-4 text-center text-sm text-muted-foreground">
                  No results for “{query.trim()}”
                </div>
              ) : null}
            </Command.List>
          </Command>
        </DialogContent>
      </Dialog>
    </>
  );
}
