import {
  Eye,
  FileText,
  Link2,
  MessageSquare,
  MessagesSquare,
  PenLine,
  Plus,
  Tags,
} from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { EmptyState } from "@/components/admin/empty-state";
import { PageHeader } from "@/components/admin/page-header";
import { Panel, PanelHeader } from "@/components/admin/panel";
import { StatCard } from "@/components/admin/stat-card";
import { StatusBadge } from "@/components/admin/status-badge";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatDateTime, formatRelative } from "@/lib/utils";
import { getDashboardStats } from "@/server/services/stats";

export const metadata: Metadata = {
  title: "仪表盘",
};

export default async function AdminDashboardPage() {
  const stats = await getDashboardStats();

  const quickLinks = [
    { href: "/admin/posts/new", label: "写文章", icon: PenLine },
    { href: "/admin/moments", label: "发表说说", icon: MessagesSquare },
    { href: "/admin/categories", label: "管理分类", icon: Tags },
    { href: "/admin/messages", label: "处理留言", icon: MessageSquare },
    { href: "/admin/links", label: "管理友链", icon: Link2 },
  ];

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="仪表盘"
        description="站点内容概览与快捷入口。"
        action={
          <Button asChild>
            <Link href="/admin/posts/new">
              <Plus aria-hidden="true" />
              写文章
            </Link>
          </Button>
        }
      />

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <StatCard
          label="文章总数"
          value={stats.posts.total}
          hint={`已发布 ${stats.posts.published} · 草稿 ${stats.posts.draft}`}
          href="/admin/posts"
          icon={<FileText className="size-4" />}
        />
        <StatCard
          label="已发布"
          value={stats.posts.published}
          hint="前台可见"
          href="/admin/posts?status=published"
          icon={<Eye className="size-4" />}
        />
        <StatCard
          label="草稿"
          value={stats.posts.draft}
          hint="尚未公开"
          href="/admin/posts?status=draft"
          icon={<PenLine className="size-4" />}
        />
        <StatCard
          label="说说"
          value={stats.moments.total}
          hint="短动态"
          href="/admin/moments"
          icon={<MessagesSquare className="size-4" />}
        />
        <StatCard
          label="留言"
          value={stats.messages.total}
          hint={`待审核 ${stats.messages.pending}`}
          href="/admin/messages"
          icon={<MessageSquare className="size-4" />}
        />
        <StatCard
          label="友链"
          value={stats.links.total}
          hint={`待审核 ${stats.links.pending}`}
          href="/admin/links"
          icon={<Link2 className="size-4" />}
        />
        <StatCard
          label="总浏览"
          value={stats.views}
          hint="全部文章累计"
          icon={<Eye className="size-4" />}
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Panel className="lg:col-span-2">
          <PanelHeader
            title="最近文章"
            description="按更新时间排序"
            action={
              <Button asChild variant="ghost" size="sm">
                <Link href="/admin/posts">全部文章</Link>
              </Button>
            }
          />
          {stats.recentPosts.length === 0 ? (
            <EmptyState text="还没有文章" />
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>标题</TableHead>
                  <TableHead>状态</TableHead>
                  <TableHead className="text-right">浏览</TableHead>
                  <TableHead className="text-right">更新时间</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {stats.recentPosts.map((post) => (
                  <TableRow key={post.id}>
                    <TableCell className="max-w-[16rem]">
                      <Link
                        href={`/admin/posts/${post.id}/edit`}
                        className="truncate underline-offset-4 hover:underline"
                      >
                        {post.title}
                      </Link>
                    </TableCell>
                    <TableCell>
                      <StatusBadge status={post.status} />
                    </TableCell>
                    <TableCell className="text-right font-mono text-xs tabular-nums">
                      {post.views}
                    </TableCell>
                    <TableCell className="text-right font-mono text-xs text-muted-foreground">
                      {formatRelative(post.updatedAt)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </Panel>

        <div className="flex flex-col gap-4">
          <Panel>
            <PanelHeader title="最近留言" description="最新 5 条" />
            {stats.recentMessages.length === 0 ? (
              <EmptyState text="还没有留言" />
            ) : (
              <ul className="divide-y divide-line">
                {stats.recentMessages.map((message) => (
                  <li key={message.id} className="px-4 py-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-sm">{message.nickname}</span>
                      <StatusBadge status={message.status} />
                    </div>
                    <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">
                      {message.content}
                    </p>
                    <p className="mt-1 font-mono text-xs text-muted-foreground">
                      {formatDateTime(message.createdAt)}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </Panel>

          <Panel>
            <PanelHeader title="快捷入口" description="常用操作" />
            <div className="flex flex-wrap gap-2 p-4">
              {quickLinks.map((item) => {
                const Icon = item.icon;
                return (
                  <Button key={item.href} asChild variant="outline" size="sm">
                    <Link href={item.href}>
                      <Icon aria-hidden="true" />
                      {item.label}
                    </Link>
                  </Button>
                );
              })}
            </div>
          </Panel>
        </div>
      </div>
    </div>
  );
}
