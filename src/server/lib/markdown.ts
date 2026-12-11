import rehypePrettyCode from "rehype-pretty-code";
import rehypeSlug from "rehype-slug";
import rehypeStringify from "rehype-stringify";
import remarkGfm from "remark-gfm";
import remarkParse from "remark-parse";
import remarkRehype from "remark-rehype";
import { unified } from "unified";
import type { TocItem } from "@/server/db/schema";

export interface RenderedMarkdown {
  html: string;
  toc: TocItem[];
  wordCount: number;
  readingTime: number;
  /** 未手写摘要时，从正文提取的纯文本开头 */
  excerpt: string;
}

const processor = unified()
  .use(remarkParse)
  .use(remarkGfm)
  .use(remarkRehype)
  .use(rehypeSlug)
  .use(rehypePrettyCode, {
    theme: { light: "min-light", dark: "min-dark" },
    keepBackground: false,
    defaultLang: "text",
  })
  .use(rehypeStringify);

function decodeEntities(text: string): string {
  return text
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, " ");
}

function extractToc(html: string): TocItem[] {
  const toc: TocItem[] = [];
  const regex = /<h([1-4])\b[^>]*\bid="([^"]+)"[^>]*>([\s\S]*?)<\/h\1>/g;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(html)) !== null) {
    const text = decodeEntities(match[3]!.replace(/<[^>]+>/g, "")).trim();
    if (text) {
      toc.push({ id: match[2]!, text, level: Number(match[1]) });
    }
  }
  return toc;
}

/** 去掉代码块、标题、表格、分隔线与单独成行的图片，只保留正文段落 */
export function extractProse(markdown: string): string {
  return markdown
    .replace(/```[\s\S]*?```/g, "\n")
    .replace(/~~~[\s\S]*?~~~/g, "\n")
    .split("\n")
    .filter((line) => {
      const trimmed = line.trim();
      if (!trimmed) return false;
      if (/^#{1,6}\s/.test(trimmed)) return false;
      if (/^\|.*\|$/.test(trimmed)) return false;
      if (/^([-*_]\s*){3,}$/.test(trimmed)) return false;
      if (/^!\[/.test(trimmed)) return false;
      return true;
    })
    .join("\n");
}

/** 去掉 Markdown 标记，得到近似纯文本 */
export function stripMarkdown(markdown: string): string {
  return markdown
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/~~~[\s\S]*?~~~/g, " ")
    .replace(/`([^`]*)`/g, "$1")
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/^\s{0,3}>\s?/gm, "")
    .replace(/^\s{0,3}#{1,6}\s+/gm, "")
    .replace(/^\s{0,3}([-*+]|\d+\.)\s+/gm, "")
    .replace(/^\s{0,3}([-*_]\s*){3,}$/gm, " ")
    .replace(/\|/g, " ")
    .replace(/\*\*([^*]+)\*\*/g, "$1")
    .replace(/__([^_]+)__/g, "$1")
    .replace(/(^|[^\w*])\*([^*\n]+)\*(?![\w*])/g, "$1$2")
    .replace(/(^|[^\w_])_([^_\n]+)_(?![\w_])/g, "$1$2")
    .replace(/~~([^~]+)~~/g, "$1")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function countWords(text: string): number {
  const cjk = text.match(/[\u3400-\u9fff\uf900-\ufaff]/g)?.length ?? 0;
  const latin = text.replace(/[\u3400-\u9fff\uf900-\ufaff]/g, " ").match(/[A-Za-z0-9_'-]+/g)?.length ?? 0;
  return cjk + latin;
}

/** 渲染 Markdown 为 HTML，并提取目录、字数、阅读时长与默认摘要 */
export async function renderMarkdown(markdown: string): Promise<RenderedMarkdown> {
  const source = markdown ?? "";
  const file = await processor.process(source);
  const html = String(file);
  const plain = stripMarkdown(source);
  const prose = stripMarkdown(extractProse(source)) || plain;
  const wordCount = countWords(plain);
  return {
    html,
    toc: extractToc(html),
    wordCount,
    readingTime: Math.max(1, Math.round(wordCount / 300)),
    excerpt: prose.slice(0, 160),
  };
}
