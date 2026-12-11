"use client";

import {
  Bold,
  Code,
  Code2,
  Heading2,
  Image as ImageIcon,
  Images,
  Italic,
  Link as LinkIcon,
  List,
  ListOrdered,
  Loader2,
  Quote,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { MediaPicker } from "@/components/admin/media-picker";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { adminApi, errorMessage } from "@/lib/admin-api";
import { cn } from "@/lib/utils";

interface Selection {
  start: number;
  end: number;
}

interface PreviewPayload {
  html: string;
  toc: Array<{ id: string; text: string; level: number }>;
  wordCount: number;
  readingTime: number;
  excerpt: string;
}

function wrap(
  value: string,
  selection: Selection,
  before: string,
  after: string,
  placeholder: string,
): { text: string; selection: Selection } {
  const selected = value.slice(selection.start, selection.end);
  const inner = selected || placeholder;
  const text = value.slice(0, selection.start) + before + inner + after + value.slice(selection.end);
  const start = selection.start + before.length;
  return { text, selection: { start, end: start + inner.length } };
}

/** 给当前行加前缀（标题、引用、列表） */
function prefixLine(
  value: string,
  selection: Selection,
  prefix: string,
): { text: string; selection: Selection } {
  const lineStart = value.lastIndexOf("\n", selection.start - 1) + 1;
  const lineEndIndex = value.indexOf("\n", selection.end);
  const lineEnd = lineEndIndex === -1 ? value.length : lineEndIndex;
  const line = value.slice(lineStart, lineEnd);
  const nextPrefix = line.startsWith(prefix) ? "" : prefix;
  const text = value.slice(0, lineStart) + nextPrefix + line + value.slice(lineEnd);
  const delta = nextPrefix.length - prefix.length;
  return {
    text,
    selection: { start: selection.start + delta, end: selection.end + delta },
  };
}

export function MarkdownEditor({
  value,
  onChange,
  className,
}: {
  value: string;
  onChange: (next: string) => void;
  className?: string;
}) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const pendingSelection = useRef<Selection | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [tab, setTab] = useState("edit");
  const [preview, setPreview] = useState<PreviewPayload | null>(null);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);

  // 受控 textarea 更新后，把光标恢复到工具栏操作指定的位置
  useEffect(() => {
    const element = textareaRef.current;
    const selection = pendingSelection.current;
    if (!element || !selection) return;
    pendingSelection.current = null;
    element.focus();
    element.setSelectionRange(selection.start, selection.end);
  }, [value]);

  function currentSelection(): Selection {
    const element = textareaRef.current;
    if (!element) return { start: value.length, end: value.length };
    return { start: element.selectionStart, end: element.selectionEnd };
  }

  function commit(text: string, selection: Selection) {
    pendingSelection.current = selection;
    onChange(text);
  }

  async function loadPreview() {
    setPreviewLoading(true);
    try {
      const result = await adminApi.post<PreviewPayload>("/api/v1/admin/preview", {
        content: value,
      });
      setPreview(result);
    } catch (err) {
      toast.error(errorMessage(err, "预览失败"));
    } finally {
      setPreviewLoading(false);
    }
  }

  useEffect(() => {
    if (tab !== "preview") return;
    const timer = setTimeout(() => {
      void loadPreview();
    }, 300);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab, value]);

  const tools = [
    {
      key: "heading",
      label: "标题",
      icon: Heading2,
      run: () => {
        const result = prefixLine(value, currentSelection(), "## ");
        commit(result.text, result.selection);
      },
    },
    {
      key: "bold",
      label: "粗体",
      icon: Bold,
      run: () => {
        const result = wrap(value, currentSelection(), "**", "**", "粗体");
        commit(result.text, result.selection);
      },
    },
    {
      key: "italic",
      label: "斜体",
      icon: Italic,
      run: () => {
        const result = wrap(value, currentSelection(), "*", "*", "斜体");
        commit(result.text, result.selection);
      },
    },
    {
      key: "link",
      label: "链接",
      icon: LinkIcon,
      run: () => {
        const result = wrap(value, currentSelection(), "[", "](https://)", "链接文字");
        commit(result.text, result.selection);
      },
    },
    {
      key: "code",
      label: "行内代码",
      icon: Code,
      run: () => {
        const result = wrap(value, currentSelection(), "`", "`", "code");
        commit(result.text, result.selection);
      },
    },
    {
      key: "codeblock",
      label: "代码块",
      icon: Code2,
      run: () => {
        const selection = currentSelection();
        const selected = value.slice(selection.start, selection.end) || "代码";
        const text =
          value.slice(0, selection.start) +
          "```\n" +
          selected +
          "\n```" +
          value.slice(selection.end);
        commit(text, {
          start: selection.start + 4,
          end: selection.start + 4 + selected.length,
        });
      },
    },
    {
      key: "quote",
      label: "引用",
      icon: Quote,
      run: () => {
        const result = prefixLine(value, currentSelection(), "> ");
        commit(result.text, result.selection);
      },
    },
    {
      key: "ul",
      label: "无序列表",
      icon: List,
      run: () => {
        const result = prefixLine(value, currentSelection(), "- ");
        commit(result.text, result.selection);
      },
    },
    {
      key: "ol",
      label: "有序列表",
      icon: ListOrdered,
      run: () => {
        const result = prefixLine(value, currentSelection(), "1. ");
        commit(result.text, result.selection);
      },
    },
    {
      key: "image",
      label: "图片",
      icon: ImageIcon,
      run: () => fileInputRef.current?.click(),
    },
    {
      key: "media",
      label: "从媒体库插入",
      icon: Images,
      run: () => setPickerOpen(true),
    },
  ];

  /** 在光标处插入一张图片的 Markdown */
  function insertImage(name: string, url: string) {
    const selection = currentSelection();
    const snippet = `![${name}](${url})`;
    const text = value.slice(0, selection.start) + snippet + value.slice(selection.end);
    commit(text, {
      start: selection.start + snippet.length,
      end: selection.start + snippet.length,
    });
  }

  async function handleUpload(file: File | undefined) {
    if (!file) return;
    setUploading(true);
    try {
      const result = await adminApi.upload<{ url: string; name: string; size: number }>(file);
      insertImage(result.name, result.url);
      toast.success("图片已上传");
    } catch (err) {
      toast.error(errorMessage(err, "图片上传失败"));
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  return (
    <div className={cn("flex flex-col gap-2", className)}>
      <Tabs value={tab} onValueChange={setTab}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <TabsList>
            <TabsTrigger value="edit">编辑</TabsTrigger>
            <TabsTrigger value="preview">预览</TabsTrigger>
          </TabsList>

          <div className="flex flex-wrap items-center gap-1">
            {tools.map((tool) => {
              const Icon = tool.icon;
              return (
                <Button
                  key={tool.key}
                  type="button"
                  variant="ghost"
                  size="icon"
                  title={tool.label}
                  aria-label={tool.label}
                  onClick={tool.run}
                  disabled={tab !== "edit" || uploading}
                >
                  <Icon aria-hidden="true" />
                </Button>
              );
            })}
            <input
              ref={fileInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp,image/gif,image/avif"
              className="hidden"
              onChange={(event) => void handleUpload(event.target.files?.[0])}
            />
          </div>
        </div>

        <TabsContent value="edit" className="mt-2">
          <Textarea
            ref={textareaRef}
            value={value}
            onChange={(event) => onChange(event.target.value)}
            placeholder="用 Markdown 写正文…"
            className="min-h-[26rem] font-mono text-sm leading-relaxed"
            spellCheck={false}
          />
        </TabsContent>

        <TabsContent value="preview" className="mt-2">
          <div className="min-h-[26rem] rounded-md border px-4 py-3">
            {previewLoading ? (
              <p className="flex items-center gap-2 font-mono text-xs text-muted-foreground">
                <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
                渲染中…
              </p>
            ) : preview ? (
              <>
                <div className="mb-4 flex flex-wrap gap-3 border-b border-line pb-2 font-mono text-xs text-muted-foreground">
                  <span>字数 {preview.wordCount}</span>
                  <span>约 {preview.readingTime} 分钟</span>
                  {preview.toc.length > 0 ? <span>目录 {preview.toc.length} 节</span> : null}
                </div>
                <div
                  className="typeset"
                  dangerouslySetInnerHTML={{ __html: preview.html }}
                />
              </>
            ) : (
              <p className="font-mono text-xs text-muted-foreground">暂无预览内容</p>
            )}
          </div>
        </TabsContent>
      </Tabs>

      <MediaPicker
        open={pickerOpen}
        onOpenChange={setPickerOpen}
        onSelect={(media) => insertImage(media.name || media.key, media.url)}
        title="从媒体库插入图片"
      />
    </div>
  );
}
