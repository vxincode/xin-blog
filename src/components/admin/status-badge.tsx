import { Badge } from "@/components/ui/badge";

const LABELS: Record<string, string> = {
  published: "已发布",
  draft: "草稿",
  pending: "待审核",
  approved: "已通过",
  spam: "垃圾",
  rejected: "已拒绝",
};

const VARIANTS: Record<string, "default" | "outline" | "destructive" | "solid"> = {
  published: "solid",
  draft: "outline",
  pending: "outline",
  approved: "default",
  spam: "destructive",
  rejected: "destructive",
};

export function StatusBadge({ status }: { status: string }) {
  return (
    <Badge variant={VARIANTS[status] ?? "default"}>{LABELS[status] ?? status}</Badge>
  );
}
