type ViewTransitionDocument = Document & {
  startViewTransition?: (callback: () => void) => {
    ready: Promise<void>;
    finished: Promise<void>;
  };
};

export interface TransitionOrigin {
  x: number;
  y: number;
}

/**
 * 执行主题切换，并尽量播放过渡动效。
 *
 * - 支持 View Transitions 的浏览器：从 origin（默认视口中心）圆形揭示新主题
 * - 不支持、或用户开启了「减少动态效果」：直接切换
 *
 * apply 必须是同步修改 DOM 的函数（View Transition 要在回调返回后立刻拍新快照）。
 */
export function switchThemeWithTransition(apply: () => void, origin?: TransitionOrigin): void {
  const doc = document as ViewTransitionDocument;
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  if (typeof doc.startViewTransition !== "function" || reducedMotion) {
    apply();
    return;
  }

  const x = origin?.x ?? window.innerWidth / 2;
  const y = origin?.y ?? window.innerHeight / 2;
  // 圆要盖住整个视口：半径取到最远角的距离
  const radius = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));

  const root = document.documentElement;
  root.classList.add("theme-transitioning");

  let transition: ReturnType<NonNullable<ViewTransitionDocument["startViewTransition"]>>;
  try {
    transition = doc.startViewTransition(apply);
  } catch {
    root.classList.remove("theme-transitioning");
    apply();
    return;
  }

  transition.ready
    .then(() => {
      root.animate(
        {
          clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`],
        },
        {
          duration: 520,
          easing: "cubic-bezier(0.22, 1, 0.36, 1)",
          pseudoElement: "::view-transition-new(root)",
        },
      );
    })
    .catch(() => {
      // 过渡被跳过（例如页面在后台），主题本身已经切换完成
    });

  const cleanup = () => root.classList.remove("theme-transitioning");
  transition.finished.catch(() => undefined).finally(cleanup);
  // 兜底：即使 finished 一直没有 settle，也要恢复页面元素的过渡
  window.setTimeout(cleanup, 1200);
}
