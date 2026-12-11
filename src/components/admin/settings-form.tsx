"use client";

import { Images, Loader2, Plus, Trash2, Upload } from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { MediaPicker } from "@/components/admin/media-picker";
import { AiSettings } from "@/components/admin/ai-settings";
import { OpsSettings } from "@/components/admin/ops-settings";
import { SmtpSettings } from "@/components/admin/smtp-settings";
import { StorageSettings } from "@/components/admin/storage-settings";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { StatusButton } from "@/components/status-button";
import { Textarea } from "@/components/ui/textarea";
import { adminApi, errorMessage } from "@/lib/admin-api";
import type {
  ProfileLink,
  ProjectMetric,
  SiteProfile,
  SocialLink,
} from "@/server/db/schema";

const ICON_OPTIONS: Array<{ value: SocialLink["icon"]; label: string }> = [
  { value: "github", label: "GitHub" },
  { value: "twitter", label: "Twitter / X" },
  { value: "mail", label: "邮件" },
  { value: "rss", label: "RSS" },
  { value: "link", label: "链接" },
  { value: "bilibili", label: "哔哩哔哩" },
  { value: "xiaohongshu", label: "小红书" },
];

/** 表单里的技术栈分组：技术名称用逗号分隔 */
type StackDraft = { label: string; items: string };

/** 表单里的教育经历：要点用换行分隔 */
type EducationDraft = {
  school: string;
  from: string;
  to: string;
  degree: string;
  field: string;
  bullets: string;
};

/** 表单里的项目：详细说明用换行分隔，标签用逗号分隔 */
type ProjectDraft = {
  name: string;
  description: string;
  detail: string;
  tags: string;
  url: string;
  links: ProfileLink[];
  metric: ProjectMetric | null;
};

/** 逗号（中英文）分隔的列表 */
function splitList(value: string): string[] {
  return value
    .split(/[,，]/)
    .map((item) => item.trim())
    .filter(Boolean);
}

/** 换行分隔的段落 */
function splitLines(value: string): string[] {
  return value
    .split("\n")
    .map((item) => item.trim())
    .filter(Boolean);
}

function Section({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-lg border bg-card p-4">
      <h2 className="text-sm font-medium">{title}</h2>
      {description ? (
        <p className="mt-0.5 font-mono text-xs text-muted-foreground">{description}</p>
      ) : null}
      <div className="mt-4 flex flex-col gap-4">{children}</div>
    </section>
  );
}

export function SettingsForm({
  profile,
  security,
}: {
  profile: SiteProfile;
  /** 「账号安全」标签页的内容（修改密码表单），放在设置表单之外 */
  security?: React.ReactNode;
}) {
  const router = useRouter();
  const [tab, setTab] = useState("basic");
  const avatarInputRef = useRef<HTMLInputElement>(null);

  const [name, setName] = useState(profile.name);
  const [brand, setBrand] = useState(profile.brand);
  const [tagline, setTagline] = useState(profile.tagline);
  const [description, setDescription] = useState(profile.description);
  const [bio, setBio] = useState(profile.bio);
  const [avatar, setAvatar] = useState(profile.avatar);
  const [location, setLocation] = useState(profile.location);
  const [email, setEmail] = useState(profile.email);
  const [socials, setSocials] = useState<SocialLink[]>(profile.socials ?? []);
  const [blogHeading, setBlogHeading] = useState(profile.blogHeading);
  const [guestbookIntro, setGuestbookIntro] = useState(profile.guestbookIntro);
  const [linksIntro, setLinksIntro] = useState(profile.linksIntro);
  const [linksApplyHint, setLinksApplyHint] = useState(profile.linksApplyHint);
  const [commentModeration, setCommentModeration] = useState(profile.commentModeration);
  const [icp, setIcp] = useState(profile.icp);
  const [introText, setIntroText] = useState(() => (profile.intro ?? []).join("\n"));
  const [stack, setStack] = useState<StackDraft[]>(() =>
    (profile.stack ?? []).map((group) => ({
      label: group.label,
      items: group.items.join(", "),
    })),
  );
  const [education, setEducation] = useState<EducationDraft[]>(() =>
    (profile.education ?? []).map((item) => ({
      school: item.school,
      from: item.from,
      to: item.to,
      degree: item.degree,
      field: item.field,
      bullets: item.bullets.join("\n"),
    })),
  );
  const [projects, setProjects] = useState<ProjectDraft[]>(() =>
    (profile.projects ?? []).map((project) => ({
      name: project.name,
      description: project.description,
      detail: project.detail.join("\n"),
      tags: project.tags.join(", "),
      url: project.url,
      links: project.links.map((link) => ({ ...link })),
      metric: project.metric ? { ...project.metric } : null,
    })),
  );
  const [githubUsername, setGithubUsername] = useState(profile.githubUsername);
  const [sourceCode, setSourceCode] = useState(profile.sourceCode);
  const [license, setLicense] = useState(profile.license);
  const [inspiredBy, setInspiredBy] = useState<ProfileLink[]>(() =>
    (profile.inspiredBy ?? []).map((link) => ({ ...link })),
  );
  const [saveStatus, setSaveStatus] = useState<"idle" | "loading" | "success">("idle");
  const [uploading, setUploading] = useState(false);
  const [avatarPickerOpen, setAvatarPickerOpen] = useState(false);

  function updateSocial(index: number, patch: Partial<SocialLink>) {
    setSocials((current) =>
      current.map((item, position) => (position === index ? { ...item, ...patch } : item)),
    );
  }

  function updateStack(index: number, patch: Partial<StackDraft>) {
    setStack((current) =>
      current.map((item, position) => (position === index ? { ...item, ...patch } : item)),
    );
  }

  function updateEducation(index: number, patch: Partial<EducationDraft>) {
    setEducation((current) =>
      current.map((item, position) => (position === index ? { ...item, ...patch } : item)),
    );
  }

  function updateProject(index: number, patch: Partial<ProjectDraft>) {
    setProjects((current) =>
      current.map((item, position) => (position === index ? { ...item, ...patch } : item)),
    );
  }

  function updateProjectLink(projectIndex: number, linkIndex: number, patch: Partial<ProfileLink>) {
    setProjects((current) =>
      current.map((project, position) =>
        position !== projectIndex
          ? project
          : {
              ...project,
              links: project.links.map((link, position2) =>
                position2 === linkIndex ? { ...link, ...patch } : link,
              ),
            },
      ),
    );
  }

  function updateInspiredBy(index: number, patch: Partial<ProfileLink>) {
    setInspiredBy((current) =>
      current.map((item, position) => (position === index ? { ...item, ...patch } : item)),
    );
  }

  async function handleAvatarUpload(file: File | undefined) {
    if (!file) return;
    setUploading(true);
    try {
      const result = await adminApi.upload<{ url: string }>(file);
      setAvatar(result.url);
      toast.success("头像已上传，别忘了保存");
    } catch (err) {
      toast.error(errorMessage(err, "头像上传失败"));
    } finally {
      setUploading(false);
      if (avatarInputRef.current) avatarInputRef.current.value = "";
    }
  }

  /** 改动任何字段后，保存按钮立刻恢复可点 */
  function handleFormChange() {
    setSaveStatus((current) => (current === "success" ? "idle" : current));
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saveStatus !== "idle") return;
    setSaveStatus("loading");
    try {
      await adminApi.put("/api/v1/admin/settings", {
        name: name.trim(),
        brand: brand.trim(),
        tagline: tagline.trim(),
        description: description.trim(),
        bio: bio.trim(),
        avatar: avatar.trim(),
        location: location.trim(),
        email: email.trim(),
        socials: socials
          .filter((item) => item.label.trim() && item.href.trim())
          .map((item) => ({
            label: item.label.trim(),
            href: item.href.trim(),
            icon: item.icon,
          })),
        blogHeading: blogHeading.trim(),
        guestbookIntro: guestbookIntro.trim(),
        linksIntro: linksIntro.trim(),
        linksApplyHint: linksApplyHint.trim(),
        commentModeration,
        icp: icp.trim(),
        intro: splitLines(introText),
        stack: stack
          .filter((group) => group.label.trim())
          .map((group) => ({
            label: group.label.trim(),
            items: splitList(group.items),
          })),
        education: education
          .filter((item) => item.school.trim())
          .map((item) => ({
            school: item.school.trim(),
            from: item.from.trim(),
            to: item.to.trim(),
            degree: item.degree.trim(),
            field: item.field.trim(),
            bullets: splitLines(item.bullets),
          })),
        projects: projects
          .filter((project) => project.name.trim())
          .map((project) => ({
            name: project.name.trim(),
            description: project.description.trim(),
            detail: splitLines(project.detail),
            links: project.links
              .filter((link) => link.label.trim() && link.href.trim())
              .map((link) => ({ label: link.label.trim(), href: link.href.trim() })),
            tags: splitList(project.tags),
            url: project.url.trim(),
            metric: project.metric
              ? {
                  icon: project.metric.icon,
                  value: project.metric.value.trim(),
                  label: project.metric.label.trim(),
                }
              : null,
          })),
        githubUsername: githubUsername.trim(),
        sourceCode: sourceCode.trim(),
        license: license.trim(),
        inspiredBy: inspiredBy
          .filter((link) => link.label.trim() && link.href.trim())
          .map((link) => ({ label: link.label.trim(), href: link.href.trim() })),
      });
      toast.success("站点设置已保存");
      setSaveStatus("success");
      router.refresh();
    } catch (err) {
      toast.error(errorMessage(err, "保存失败"));
      setSaveStatus("idle");
    }
  }

  return (
    <Tabs value={tab} onValueChange={setTab} className="flex flex-col gap-4">
      <div className="no-scrollbar overflow-x-auto">
        <TabsList>
          <TabsTrigger value="basic">基本信息</TabsTrigger>
          <TabsTrigger value="content">社交与文案</TabsTrigger>
          <TabsTrigger value="home">首页</TabsTrigger>
          <TabsTrigger value="footer">页脚</TabsTrigger>
          <TabsTrigger value="storage">对象存储</TabsTrigger>
          <TabsTrigger value="smtp">邮件</TabsTrigger>
          <TabsTrigger value="ai">AI 摘要</TabsTrigger>
          <TabsTrigger value="ops">运维</TabsTrigger>
          <TabsTrigger value="security">账号安全</TabsTrigger>
        </TabsList>
      </div>

      <form onSubmit={handleSubmit} onChange={handleFormChange} className="flex flex-col gap-4">
      <TabsContent value="basic" className="flex flex-col gap-4">
      <Section title="基本信息" description="站点的名字与一句话介绍">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="site-name">站点名称</Label>
            <Input
              id="site-name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="我的博客"
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="site-brand">像素 Logo 文字</Label>
            <Input
              id="site-brand"
              value={brand}
              onChange={(event) => setBrand(event.target.value)}
              placeholder="BLOG"
              maxLength={8}
              className="font-mono text-sm uppercase"
            />
            <p className="font-mono text-xs text-muted-foreground">
              最多 8 个拉丁字母或数字，用于页头像素 Logo。
            </p>
          </div>
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="site-tagline">一句话标语</Label>
          <Input
            id="site-tagline"
            value={tagline}
            onChange={(event) => setTagline(event.target.value)}
            placeholder="写代码，也记录生活。"
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="site-description">站点描述</Label>
          <Textarea
            id="site-description"
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            placeholder="用于搜索引擎与分享卡片"
            className="min-h-16"
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="site-bio">个人简介</Label>
          <Textarea
            id="site-bio"
            value={bio}
            onChange={(event) => setBio(event.target.value)}
            placeholder="关于你自己"
            className="min-h-16"
          />
        </div>
      </Section>

      <Section title="联系方式与头像" description="展示在侧边栏与页脚">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="site-avatar">头像地址</Label>
          <div className="flex gap-2">
            <Input
              id="site-avatar"
              value={avatar}
              onChange={(event) => setAvatar(event.target.value)}
              placeholder="https://example.com/avatar.png"
              className="font-mono text-sm"
            />
            <input
              ref={avatarInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp,image/gif,image/avif"
              className="hidden"
              onChange={(event) => void handleAvatarUpload(event.target.files?.[0])}
            />
            <Button
              type="button"
              variant="outline"
              onClick={() => avatarInputRef.current?.click()}
              disabled={uploading}
            >
              {uploading ? (
                <Loader2 className="animate-spin" aria-hidden="true" />
              ) : (
                <Upload aria-hidden="true" />
              )}
              上传
            </Button>
            <Button type="button" variant="outline" onClick={() => setAvatarPickerOpen(true)}>
              <Images aria-hidden="true" />
              媒体库
            </Button>
          </div>
          <MediaPicker
            open={avatarPickerOpen}
            onOpenChange={setAvatarPickerOpen}
            onSelect={(media) => setAvatar(media.url)}
            title="选择头像"
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="site-location">所在地</Label>
            <Input
              id="site-location"
              value={location}
              onChange={(event) => setLocation(event.target.value)}
              placeholder="中国"
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="site-email">邮箱</Label>
            <Input
              id="site-email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="hello@example.com"
              className="font-mono text-sm"
            />
          </div>
        </div>
      </Section>
      </TabsContent>

      <TabsContent value="content" className="flex flex-col gap-4">
      <Section title="社交链接" description="最多 8 个">
        {socials.length === 0 ? (
          <p className="font-mono text-xs text-muted-foreground">还没有社交链接</p>
        ) : null}

        {socials.map((social, index) => (
          <div key={index} className="flex flex-wrap items-end gap-2">
            <div className="flex min-w-32 flex-1 flex-col gap-1.5">
              <Label htmlFor={`social-label-${index}`}>名称</Label>
              <Input
                id={`social-label-${index}`}
                value={social.label}
                onChange={(event) => updateSocial(index, { label: event.target.value })}
                placeholder="GitHub"
              />
            </div>
            <div className="flex min-w-48 flex-[2] flex-col gap-1.5">
              <Label htmlFor={`social-href-${index}`}>地址</Label>
              <Input
                id={`social-href-${index}`}
                value={social.href}
                onChange={(event) => updateSocial(index, { href: event.target.value })}
                placeholder="https://github.com"
                className="font-mono text-sm"
              />
            </div>
            <div className="flex min-w-28 flex-col gap-1.5">
              <Label htmlFor={`social-icon-${index}`}>图标</Label>
              <Select
                value={social.icon}
                onValueChange={(next) =>
                  updateSocial(index, { icon: next as SocialLink["icon"] })
                }
              >
                <SelectTrigger id={`social-icon-${index}`}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {ICON_OPTIONS.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label="删除该社交链接"
              onClick={() => setSocials((current) => current.filter((_, i) => i !== index))}
              className="mb-0.5 text-muted-foreground hover:text-destructive"
            >
              <Trash2 aria-hidden="true" />
            </Button>
          </div>
        ))}

        <Button
          type="button"
          variant="outline"
          className="w-fit"
          disabled={socials.length >= 8}
          onClick={() =>
            setSocials((current) => [...current, { label: "", href: "", icon: "link" }])
          }
        >
          <Plus aria-hidden="true" />
          添加社交链接
        </Button>
      </Section>

      <Section title="页面文案" description="各页面顶部的标题与引导文字">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="site-blog-heading">文章页标题</Label>
          <Input
            id="site-blog-heading"
            value={blogHeading}
            onChange={(event) => setBlogHeading(event.target.value)}
            placeholder="记录开发、技术和日常的思考。"
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="site-guestbook-intro">留言页引导</Label>
          <Textarea
            id="site-guestbook-intro"
            value={guestbookIntro}
            onChange={(event) => setGuestbookIntro(event.target.value)}
            placeholder="想说什么都可以写在这里。"
            className="min-h-16"
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="site-links-intro">友链页引导</Label>
          <Textarea
            id="site-links-intro"
            value={linksIntro}
            onChange={(event) => setLinksIntro(event.target.value)}
            placeholder="这些是我常读的博客和朋友们的网站。"
            className="min-h-16"
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="site-links-apply">友链申请说明</Label>
          <Textarea
            id="site-links-apply"
            value={linksApplyHint}
            onChange={(event) => setLinksApplyHint(event.target.value)}
            placeholder="想交换友链？填写下面的表单。"
            className="min-h-16"
          />
        </div>
      </Section>

      <Section title="评论与备案" description="留言审核开关与备案号">
        <div className="flex items-center justify-between gap-3 rounded-md border px-3 py-2">
          <div>
            <Label htmlFor="site-moderation" className="font-normal">
              留言需要审核
            </Label>
            <p className="mt-0.5 text-xs text-muted-foreground">
              开启后新留言需要审核通过才会在前台显示。
            </p>
          </div>
          <Switch
            id="site-moderation"
            checked={commentModeration}
            onCheckedChange={setCommentModeration}
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="site-icp">备案号</Label>
          <Input
            id="site-icp"
            value={icp}
            onChange={(event) => setIcp(event.target.value)}
            placeholder="京ICP备 00000000 号"
            className="font-mono text-sm"
          />
        </div>
      </Section>
      </TabsContent>

      <TabsContent value="home" className="flex flex-col gap-4">
      <Section title="首页 · About" description="首页 About 区块的自我介绍">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="site-intro">About 段落</Label>
          <Textarea
            id="site-intro"
            value={introText}
            onChange={(event) => setIntroText(event.target.value)}
            placeholder={
              "这里是个人博客，用来记录做过的东西和正在做的事。\n平时写代码，也折腾一些自己用得上的小工具。"
            }
            className="min-h-32"
          />
          <p className="text-xs text-muted-foreground">
            每行一段，按顺序显示在首页；段落里支持{" "}
            <code className="font-mono">[文字](链接)</code> 语法。
          </p>
        </div>
      </Section>

      <Section title="首页 · Stack" description="首页展示的技术栈分组">
        {stack.length === 0 ? (
          <p className="text-xs text-muted-foreground">还没有分组</p>
        ) : null}

        {stack.map((group, index) => (
          <div key={index} className="flex flex-wrap items-end gap-2">
            <div className="flex min-w-32 flex-1 flex-col gap-1.5">
              <Label htmlFor={`stack-label-${index}`}>分组名</Label>
              <Input
                id={`stack-label-${index}`}
                value={group.label}
                onChange={(event) => updateStack(index, { label: event.target.value })}
                placeholder="前端"
              />
            </div>
            <div className="flex min-w-48 flex-[2] flex-col gap-1.5">
              <Label htmlFor={`stack-items-${index}`}>技术名称</Label>
              <Input
                id={`stack-items-${index}`}
                value={group.items}
                onChange={(event) => updateStack(index, { items: event.target.value })}
                placeholder="React, Next.js, Tailwind CSS"
              />
            </div>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label="删除该分组"
              onClick={() => setStack((current) => current.filter((_, i) => i !== index))}
              className="mb-0.5 text-muted-foreground hover:text-destructive"
            >
              <Trash2 aria-hidden="true" />
            </Button>
          </div>
        ))}

        <Button
          type="button"
          variant="outline"
          className="w-fit"
          onClick={() => setStack((current) => [...current, { label: "", items: "" }])}
        >
          <Plus aria-hidden="true" />
          添加分组
        </Button>

        <p className="text-xs text-muted-foreground">
          技术名称如果在图标库里能查到，会自动显示图标并链接到官网。
        </p>
      </Section>

      <Section title="首页 · Education" description="首页展示的教育经历">
        {education.length === 0 ? (
          <p className="text-xs text-muted-foreground">还没有教育经历</p>
        ) : null}

        {education.map((item, index) => (
          <div key={index} className="flex flex-col gap-3 rounded-md border p-3">
            <div className="flex items-center justify-between gap-2">
              <p className="font-mono text-xs text-muted-foreground">经历 {index + 1}</p>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label="删除该教育经历"
                onClick={() =>
                  setEducation((current) => current.filter((_, i) => i !== index))
                }
                className="text-muted-foreground hover:text-destructive"
              >
                <Trash2 aria-hidden="true" />
              </Button>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-1.5 sm:col-span-2">
                <Label htmlFor={`education-school-${index}`}>学校</Label>
                <Input
                  id={`education-school-${index}`}
                  value={item.school}
                  onChange={(event) => updateEducation(index, { school: event.target.value })}
                  placeholder="你的学校"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor={`education-from-${index}`}>开始时间</Label>
                <Input
                  id={`education-from-${index}`}
                  value={item.from}
                  onChange={(event) => updateEducation(index, { from: event.target.value })}
                  placeholder="09.2022"
                  className="font-mono text-sm"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor={`education-to-${index}`}>结束时间</Label>
                <Input
                  id={`education-to-${index}`}
                  value={item.to}
                  onChange={(event) => updateEducation(index, { to: event.target.value })}
                  placeholder="06.2026"
                  className="font-mono text-sm"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor={`education-degree-${index}`}>学位</Label>
                <Input
                  id={`education-degree-${index}`}
                  value={item.degree}
                  onChange={(event) => updateEducation(index, { degree: event.target.value })}
                  placeholder="本科"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor={`education-field-${index}`}>专业</Label>
                <Input
                  id={`education-field-${index}`}
                  value={item.field}
                  onChange={(event) => updateEducation(index, { field: event.target.value })}
                  placeholder="软件工程"
                />
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor={`education-bullets-${index}`}>经历要点</Label>
              <Textarea
                id={`education-bullets-${index}`}
                value={item.bullets}
                onChange={(event) => updateEducation(index, { bullets: event.target.value })}
                placeholder={"在这里写一条经历。\n再写一条。"}
                className="min-h-20"
              />
              <p className="text-xs text-muted-foreground">每行一条要点。</p>
            </div>
          </div>
        ))}

        <Button
          type="button"
          variant="outline"
          className="w-fit"
          onClick={() =>
            setEducation((current) => [
              ...current,
              { school: "", from: "", to: "", degree: "", field: "", bullets: "" },
            ])
          }
        >
          <Plus aria-hidden="true" />
          添加教育经历
        </Button>

        <p className="text-xs text-muted-foreground">
          留空（删除全部条目）则首页不显示这个区块。
        </p>
      </Section>

      <Section title="首页 · Projects" description="首页展示的项目卡片">
        {projects.length === 0 ? (
          <p className="text-xs text-muted-foreground">还没有项目</p>
        ) : null}

        {projects.map((project, index) => (
          <div key={index} className="flex flex-col gap-3 rounded-md border p-3">
            <div className="flex items-center justify-between gap-2">
              <p className="font-mono text-xs text-muted-foreground">项目 {index + 1}</p>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label="删除该项目"
                onClick={() => setProjects((current) => current.filter((_, i) => i !== index))}
                className="text-muted-foreground hover:text-destructive"
              >
                <Trash2 aria-hidden="true" />
              </Button>
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor={`project-name-${index}`}>名称</Label>
              <Input
                id={`project-name-${index}`}
                value={project.name}
                onChange={(event) => updateProject(index, { name: event.target.value })}
                placeholder="个人博客"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor={`project-description-${index}`}>简介</Label>
              <Textarea
                id={`project-description-${index}`}
                value={project.description}
                onChange={(event) =>
                  updateProject(index, { description: event.target.value })
                }
                placeholder="一句话介绍这个项目"
                className="min-h-16"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor={`project-url-${index}`}>打开项目链接</Label>
                <Input
                  id={`project-url-${index}`}
                  value={project.url}
                  onChange={(event) => updateProject(index, { url: event.target.value })}
                  placeholder="https://example.com/project"
                  className="font-mono text-sm"
                />
                <p className="text-xs text-muted-foreground">留空则不显示「打开项目」。</p>
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor={`project-tags-${index}`}>标签</Label>
                <Input
                  id={`project-tags-${index}`}
                  value={project.tags}
                  onChange={(event) => updateProject(index, { tags: event.target.value })}
                  placeholder="TypeScript, Next.js"
                />
                <p className="text-xs text-muted-foreground">用逗号分隔。</p>
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor={`project-detail-${index}`}>详细说明</Label>
              <Textarea
                id={`project-detail-${index}`}
                value={project.detail}
                onChange={(event) => updateProject(index, { detail: event.target.value })}
                placeholder={"第一段说明。\n第二段说明。"}
                className="min-h-24"
              />
              <p className="text-xs text-muted-foreground">
                每行一段，展开项目后显示；支持 <code className="font-mono">[文字](链接)</code> 语法。
              </p>
            </div>

            <div className="flex flex-col gap-2">
              <p className="text-sm font-medium">相关链接</p>
              {project.links.length === 0 ? (
                <p className="text-xs text-muted-foreground">还没有相关链接</p>
              ) : null}

              {project.links.map((link, linkIndex) => (
                <div key={linkIndex} className="flex flex-wrap items-end gap-2">
                  <div className="flex min-w-28 flex-1 flex-col gap-1.5">
                    <Label htmlFor={`project-link-label-${index}-${linkIndex}`}>名称</Label>
                    <Input
                      id={`project-link-label-${index}-${linkIndex}`}
                      value={link.label}
                      onChange={(event) =>
                        updateProjectLink(index, linkIndex, { label: event.target.value })
                      }
                      placeholder="演示"
                    />
                  </div>
                  <div className="flex min-w-48 flex-[2] flex-col gap-1.5">
                    <Label htmlFor={`project-link-href-${index}-${linkIndex}`}>地址</Label>
                    <Input
                      id={`project-link-href-${index}-${linkIndex}`}
                      value={link.href}
                      onChange={(event) =>
                        updateProjectLink(index, linkIndex, { href: event.target.value })
                      }
                      placeholder="https://example.com"
                      className="font-mono text-sm"
                    />
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label="删除该相关链接"
                    onClick={() =>
                      setProjects((current) =>
                        current.map((item, position) =>
                          position !== index
                            ? item
                            : {
                                ...item,
                                links: item.links.filter((_, i) => i !== linkIndex),
                              },
                        ),
                      )
                    }
                    className="mb-0.5 text-muted-foreground hover:text-destructive"
                  >
                    <Trash2 aria-hidden="true" />
                  </Button>
                </div>
              ))}

              <Button
                type="button"
                variant="outline"
                size="sm"
                className="w-fit"
                onClick={() =>
                  updateProject(index, {
                    links: [...project.links, { label: "", href: "" }],
                  })
                }
              >
                <Plus aria-hidden="true" />
                添加相关链接
              </Button>
            </div>

            <div className="flex flex-col gap-2">
              <p className="text-sm font-medium">指标</p>
              <div className="flex flex-wrap items-end gap-2">
                <div className="flex min-w-28 flex-col gap-1.5">
                  <Label htmlFor={`project-metric-icon-${index}`}>图标</Label>
                  <Select
                    value={project.metric?.icon ?? "none"}
                    onValueChange={(next) =>
                      updateProject(index, {
                        metric:
                          next === "none"
                            ? null
                            : {
                                icon: next as ProjectMetric["icon"],
                                value: project.metric?.value ?? "",
                                label: project.metric?.label ?? "",
                              },
                      })
                    }
                  >
                    <SelectTrigger id={`project-metric-icon-${index}`}>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">无指标</SelectItem>
                      <SelectItem value="star">star</SelectItem>
                      <SelectItem value="download">download</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex min-w-24 flex-1 flex-col gap-1.5">
                  <Label htmlFor={`project-metric-value-${index}`}>数值</Label>
                  <Input
                    id={`project-metric-value-${index}`}
                    value={project.metric?.value ?? ""}
                    disabled={!project.metric}
                    onChange={(event) =>
                      updateProject(index, {
                        metric: {
                          icon: project.metric?.icon ?? "star",
                          value: event.target.value,
                          label: project.metric?.label ?? "",
                        },
                      })
                    }
                    placeholder="773"
                    className="font-mono text-sm"
                  />
                </div>
                <div className="flex min-w-48 flex-[2] flex-col gap-1.5">
                  <Label htmlFor={`project-metric-label-${index}`}>说明</Label>
                  <Input
                    id={`project-metric-label-${index}`}
                    value={project.metric?.label ?? ""}
                    disabled={!project.metric}
                    onChange={(event) =>
                      updateProject(index, {
                        metric: {
                          icon: project.metric?.icon ?? "star",
                          value: project.metric?.value ?? "",
                          label: event.target.value,
                        },
                      })
                    }
                    placeholder="GitHub stars"
                  />
                </div>
              </div>
              <p className="text-xs text-muted-foreground">
                选「无指标」则不显示右侧指标；说明是无障碍文案，例如「GitHub stars」。
              </p>
            </div>
          </div>
        ))}

        <Button
          type="button"
          variant="outline"
          className="w-fit"
          onClick={() =>
            setProjects((current) => [
              ...current,
              {
                name: "",
                description: "",
                detail: "",
                tags: "",
                url: "",
                links: [],
                metric: null,
              },
            ])
          }
        >
          <Plus aria-hidden="true" />
          添加项目
        </Button>

        <p className="text-xs text-muted-foreground">留空则首页不显示这个区块。</p>
      </Section>
      </TabsContent>

      <TabsContent value="footer" className="flex flex-col gap-4">
      <Section title="页脚" description="页脚展示的开源信息与致谢">
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="site-github-username">GitHub 用户名</Label>
            <Input
              id="site-github-username"
              value={githubUsername}
              onChange={(event) => setGithubUsername(event.target.value)}
              placeholder="octocat"
              className="font-mono text-sm"
            />
            <p className="text-xs text-muted-foreground">
              填写后首页热力图使用 GitHub 贡献数据，否则使用本站发文记录。
            </p>
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="site-source-code">源码地址</Label>
            <Input
              id="site-source-code"
              value={sourceCode}
              onChange={(event) => setSourceCode(event.target.value)}
              placeholder="https://github.com/you/blog"
              className="font-mono text-sm"
            />
            <p className="text-xs text-muted-foreground">留空则不显示。</p>
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="site-license">许可名称</Label>
            <Input
              id="site-license"
              value={license}
              onChange={(event) => setLicense(event.target.value)}
              placeholder="MIT"
              className="font-mono text-sm"
            />
            <p className="text-xs text-muted-foreground">留空则不显示。</p>
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <p className="text-sm font-medium">Inspired by</p>
          {inspiredBy.length === 0 ? (
            <p className="text-xs text-muted-foreground">还没有致谢链接</p>
          ) : null}

          {inspiredBy.map((link, index) => (
            <div key={index} className="flex flex-wrap items-end gap-2">
              <div className="flex min-w-32 flex-1 flex-col gap-1.5">
                <Label htmlFor={`inspired-label-${index}`}>名称</Label>
                <Input
                  id={`inspired-label-${index}`}
                  value={link.label}
                  onChange={(event) => updateInspiredBy(index, { label: event.target.value })}
                  placeholder="Tailwind CSS"
                />
              </div>
              <div className="flex min-w-48 flex-[2] flex-col gap-1.5">
                <Label htmlFor={`inspired-href-${index}`}>地址</Label>
                <Input
                  id={`inspired-href-${index}`}
                  value={link.href}
                  onChange={(event) => updateInspiredBy(index, { href: event.target.value })}
                  placeholder="https://tailwindcss.com"
                  className="font-mono text-sm"
                />
              </div>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label="删除该致谢链接"
                onClick={() => setInspiredBy((current) => current.filter((_, i) => i !== index))}
                className="mb-0.5 text-muted-foreground hover:text-destructive"
              >
                <Trash2 aria-hidden="true" />
              </Button>
            </div>
          ))}

          <Button
            type="button"
            variant="outline"
            className="w-fit"
            onClick={() => setInspiredBy((current) => [...current, { label: "", href: "" }])}
          >
            <Plus aria-hidden="true" />
            添加致谢链接
          </Button>
        </div>
      </Section>
      </TabsContent>

      {/* 保存按钮吸在视口右下角：切换标签页或滚动时都可见。onStatusChange 让按钮在「已保存」后自动回到可点状态 */}
      {tab === "security" || tab === "storage" || tab === "smtp" || tab === "ai" || tab === "ops" ? null : (
        <StatusButton
          type="submit"
          status={saveStatus}
          onStatusChange={setSaveStatus}
          successLabel="已保存"
          className="sticky bottom-4 z-10 ml-auto"
        >
          保存设置
        </StatusButton>
      )}
      </form>

      {/* 下面几个标签页各自独立保存，不走站点设置表单 */}
      <TabsContent value="storage">
        <StorageSettings />
      </TabsContent>
      <TabsContent value="smtp">
        <SmtpSettings />
      </TabsContent>
      <TabsContent value="ai">
        <AiSettings />
      </TabsContent>
      <TabsContent value="ops">
        <OpsSettings />
      </TabsContent>

      <TabsContent value="security">{security}</TabsContent>
    </Tabs>
  );
}
