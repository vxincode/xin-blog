"use client";

import * as React from "react";
import { siteConfig } from "@/config/site";
import { cn } from "@/lib/utils";

function greetingFor(hour: number): string {
  if (hour >= 5 && hour < 12) return "Good morning";
  if (hour >= 12 && hour < 18) return "Good afternoon";
  return "Good evening";
}

/** 手写体的问候语：先渲染 Hello，挂载后按站点时区换成早/下午/晚上好 */
export function Greeting() {
  const [text, setText] = React.useState("Hello");
  const [faded, setFaded] = React.useState(false);

  React.useEffect(() => {
    const hour = Number(
      new Intl.DateTimeFormat("en-US", {
        timeZone: siteConfig.timezone,
        hour: "numeric",
        hour12: false,
      }).format(new Date()),
    );
    const next = greetingFor(hour);
    if (next === "Hello") return;

    setFaded(true);
    const timer = setTimeout(() => {
      setText(next);
      setFaded(false);
    }, 250);
    return () => clearTimeout(timer);
  }, []);

  return (
    <div
      id="hello-greeting"
      data-slot="panel-title"
      className={cn(
        "py-4 text-3xl font-medium tracking-tight text-balance font-handwritten leading-none transition-opacity duration-500",
        faded && "opacity-0",
      )}
    >
      {text}
    </div>
  );
}
