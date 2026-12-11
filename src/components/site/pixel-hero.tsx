"use client";

import { useEffect, useId, useMemo, useRef } from "react";
import {
  motion,
  useInView,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from "motion/react";
import { useSound } from "@/hooks/soundcn/use-sound";
import { haptic } from "@/lib/haptic";
import { metalClickSound } from "@/lib/soundcn/metal-click";
import { buildPath } from "./pixel-text";

/** 立体厚度（viewBox 单位）与厚度层数 */
const DEPTH = 24;
const LAYERS = 15;
/** 按下时正面压入的深度 */
const PRESS_DEPTH = DEPTH * 0.62;
/** 跟随鼠标的渐变半径 */
const GRADIENT_RADIUS = 240;

/** 按压回弹的弹簧参数 */
const PRESS_TRANSITION = {
  type: "spring",
  mass: 0.5,
  damping: 18,
  stiffness: 200,
} as const;

/**
 * 首页主视觉：带立体厚度的像素字。
 *
 * - 鼠标移动：字母正面轮廓的明暗渐变跟随指针（弹簧平滑）。
 * - 按下：正面朝厚度方向压入，松手后弹簧回弹，并播放一声"金属咔嗒"与触觉反馈。
 * - 系统开启"减少动态效果"或设备没有鼠标时，不跟踪指针。
 *
 * 交互机制来自组件库：motion 的弹簧、soundcn 的音效钩子、haptic 触觉反馈。
 */
export function PixelHero({ text }: { text: string }) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const svgRef = useRef<SVGSVGElement>(null);

  const [play] = useSound(metalClickSound);
  const reducedMotion = useReducedMotion();
  const inView = useInView(svgRef, { margin: "80px" });

  const mouseX = useMotionValue(0.5);
  const mouseY = useMotionValue(0.5);

  const { d, width, height } = useMemo(() => buildPath(text), [text]);
  // 由远及近的厚度层：1 → 0
  const layers = useMemo(
    () => Array.from({ length: LAYERS }, (_, index) => 1 - index / (LAYERS - 1)),
    [],
  );

  const cx = useSpring(useTransform(mouseX, [0, 1], [0, width]), {
    stiffness: 300,
    damping: 30,
    mass: 0.1,
  });
  const cy = useSpring(useTransform(mouseY, [0, 1], [0, height]), {
    stiffness: 300,
    damping: 30,
    mass: 0.1,
  });

  useEffect(() => {
    if (reducedMotion || !inView) return;
    if (window.matchMedia("(hover: none)").matches) return;

    const onMouseMove = (event: MouseEvent) => {
      mouseX.set(event.clientX / window.innerWidth);
      mouseY.set(event.clientY / window.innerHeight);
    };
    window.addEventListener("mousemove", onMouseMove);
    return () => window.removeEventListener("mousemove", onMouseMove);
  }, [reducedMotion, inView, mouseX, mouseY]);

  if (!d) return null;

  const bodyId = `pixel-hero-body-${uid}`;
  const patternId = `pixel-hero-pattern-${uid}`;
  const gradientId = `pixel-hero-gradient-${uid}`;

  return (
    <motion.svg
      ref={svgRef}
      viewBox={`0 0 ${width + DEPTH} ${height + DEPTH}`}
      fill="none"
      className="h-auto w-full cursor-pointer touch-manipulation overflow-visible select-none [--pattern:color-mix(in_oklab,var(--foreground)_12%,var(--background))] [--side:color-mix(in_oklab,var(--foreground)_9%,var(--background))] [--stroke:color-mix(in_oklab,var(--foreground)_16%,var(--background))]"
      aria-hidden="true"
      initial="normal"
      whileTap="pressed"
      onTap={() => {
        play();
        haptic();
      }}
    >
      <defs>
        <pattern id={patternId} x="0" y="0" width="10" height="10" patternUnits="userSpaceOnUse">
          <path d="M-1 1l2 -2M0 10l10 -10M9 11l2 -2" stroke="var(--pattern)" strokeWidth="1" />
        </pattern>
        <motion.radialGradient
          id={gradientId}
          cx={cx}
          cy={cy}
          r={GRADIENT_RADIUS}
          gradientUnits="userSpaceOnUse"
        >
          <stop className="dark:[stop-color:#fff]" stopColor="var(--color-zinc-700)" />
          <stop
            className="dark:[stop-color:var(--color-zinc-600)]"
            offset="1"
            stopColor="var(--color-zinc-400)"
            stopOpacity="0"
          />
        </motion.radialGradient>
        <g id={bodyId}>
          {layers.map((layer) => (
            <path key={layer} d={d} transform={`translate(${DEPTH * layer} ${DEPTH * layer})`} />
          ))}
        </g>
      </defs>

      {/* 厚度 */}
      <use href={`#${bodyId}`} fill="var(--side)" />

      {/* 正面：底色 + 斜纹 + 描边（描边明暗跟随鼠标），按下时整体压入 */}
      <motion.g
        variants={{
          normal: { x: 0, y: 0 },
          pressed: { x: PRESS_DEPTH, y: PRESS_DEPTH },
        }}
        transition={PRESS_TRANSITION}
      >
        <path d={d} fill="var(--background)" />
        <path d={d} fill={`url(#${patternId})`} />
        <path d={d} stroke="var(--stroke)" strokeWidth="1" fill="none" />
        <path d={d} stroke={`url(#${gradientId})`} strokeWidth="1" fill="none" />
      </motion.g>
    </motion.svg>
  );
}
