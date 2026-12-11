import type * as React from "react";
import { Twemoji } from "@/components/twemoji";

/**
 * 渲染一行带链接的纯文本：支持 [文字](链接) 与裸 http(s) 链接。
 * 不解析 HTML，避免注入；emoji 交给 Twemoji 渲染成统一风格的图片。
 */
export function RichText({ text }: { text: string }) {
  const parts: React.ReactNode[] = [];
  const pattern = /\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)|(https?:\/\/[^\s<>"'）】]+)/g;
  let lastIndex = 0;
  let key = 0;
  let match: RegExpExecArray | null;

  while ((match = pattern.exec(text)) !== null) {
    if (match.index > lastIndex) {
      parts.push(
        <Twemoji key={key++}>{text.slice(lastIndex, match.index)}</Twemoji>,
      );
    }
    const label = match[1] ?? match[3];
    const href = match[2] ?? match[3];
    parts.push(
      <a key={key++} href={href} target="_blank" rel="noopener noreferrer">
        {label}
      </a>,
    );
    lastIndex = match.index + match[0].length;
  }
  if (lastIndex < text.length) {
    parts.push(<Twemoji key={key++}>{text.slice(lastIndex)}</Twemoji>);
  }

  return <>{parts}</>;
}
