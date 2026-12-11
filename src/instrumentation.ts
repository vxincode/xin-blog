/**
 * Next 的启动钩子：服务器实例起来时调用一次。
 * 这里在 Node 运行时里启动进程内定时任务（自动备份、旧备份与日志清理）。
 */
export async function register() {
  // Edge 运行时没有 node:fs / pg，跳过
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  // 构建阶段不启动定时器
  if (process.env.NEXT_PHASE === "phase-production-build") return;

  const { startScheduler } = await import("@/server/services/scheduler");
  startScheduler();
}
