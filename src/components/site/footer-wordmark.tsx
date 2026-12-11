"use client";

import * as React from "react";
import { buildPath } from "./pixel-text";

/** 弹簧参数：临界阻尼，跟手但不抖 */
const SPRING = { mass: 1, damping: 25, stiffness: 150 };

/**
 * 页脚底部的大号描边像素字。
 *
 * 字标用一条纵向渐变填充：起点在顶部并跟随鼠标横向移动，终点固定在底部正中。
 * 渐变前 62.5% 是透明的，之后渐变为实色；字标整体下移 37.5% 并裁切，
 * 所以平时只看到淡描边，鼠标移上去时深色会从字母底部漫上来，并随指针左右移动。
 *
 * 动画直接改 SVG 属性，不触发 React 重渲染；系统开启"减少动态效果"时不跟随。
 */
export function FooterWordmark({ text }: { text: string }) {
  const uid = React.useId().replace(/[^a-zA-Z0-9]/g, "");
  const gradientRef = React.useRef<SVGLinearGradientElement>(null);
  const spring = React.useRef({ value: 0, velocity: 0, target: 0 });
  const frame = React.useRef(0);
  const last = React.useRef(0);

  const { d, width, height } = React.useMemo(() => buildPath(text), [text]);
  const center = width / 2;

  // 字标内容变化时把弹簧复位到正中
  React.useEffect(() => {
    spring.current = { value: center, velocity: 0, target: center };
    gradientRef.current?.setAttribute("x1", center.toFixed(2));
  }, [center]);

  React.useEffect(
    () => () => {
      if (frame.current) cancelAnimationFrame(frame.current);
    },
    [],
  );

  if (!d) return null;

  const tick = (now: number) => {
    const dt = Math.min((now - last.current) / 1000, 0.05);
    last.current = now;
    const steps = Math.max(1, Math.ceil(dt / (1 / 120)));
    const h = dt / steps;
    const state = spring.current;
    for (let step = 0; step < steps; step += 1) {
      const acceleration =
        (-SPRING.stiffness * (state.value - state.target) - SPRING.damping * state.velocity) /
        SPRING.mass;
      state.velocity += acceleration * h;
      state.value += state.velocity * h;
    }
    gradientRef.current?.setAttribute("x1", state.value.toFixed(2));

    const moving =
      Math.abs(state.velocity) > 0.01 || Math.abs(state.value - state.target) > 0.01;
    frame.current = moving ? requestAnimationFrame(tick) : 0;
  };

  const kick = () => {
    if (frame.current) return;
    last.current = performance.now();
    frame.current = requestAnimationFrame(tick);
  };

  const onMouseMove = (event: React.MouseEvent<HTMLDivElement>) => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const rect = event.currentTarget.getBoundingClientRect();
    if (rect.width === 0) return;
    const ratio = Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width));
    spring.current.target = ratio * width;
    kick();
  };

  const onMouseLeave = () => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    spring.current.target = center;
    kick();
  };

  const gradientId = `footer-wordmark-gradient-${uid}`;

  return (
    <div className="screen-line-bottom relative after:z-1 after:bg-foreground/15">
      <div className="overflow-hidden" onMouseMove={onMouseMove} onMouseLeave={onMouseLeave}>
        <div className="flex w-full translate-y-[37.5%] items-center justify-center">
          <svg
            className="container size-full"
            viewBox={`0 0 ${width} ${height}`}
            fill="none"
            aria-hidden="true"
          >
            <path d={d} fill={`url(#${gradientId})`} />
            <path className="stroke-foreground/10" d={d} strokeWidth="2" />
            <defs>
              <linearGradient
                ref={gradientRef}
                id={gradientId}
                x1={center}
                y1="1"
                x2={center}
                y2={height}
                gradientUnits="userSpaceOnUse"
              >
                <stop offset="0.625" stopColor="var(--foreground)" stopOpacity="0" />
                <stop offset="1" stopColor="var(--foreground)" />
              </linearGradient>
            </defs>
          </svg>
        </div>
      </div>

      {/* 深色模式下底部正中的一条渐隐细线 */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-0 left-1/2 hidden h-px w-[50%] max-w-full -translate-x-1/2 dark:block"
        style={{
          background:
            "linear-gradient(90deg, rgba(0, 0, 0, 0) 0%, rgba(255, 255, 255, 0) 0%, rgba(228, 228, 231, 0.3) 50%, rgba(0, 0, 0, 0) 100%)",
        }}
      />
    </div>
  );
}
