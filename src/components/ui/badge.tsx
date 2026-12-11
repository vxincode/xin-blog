import { cva, type VariantProps } from "class-variance-authority";
import type * as React from "react";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex w-fit shrink-0 items-center justify-center gap-1 rounded-full border px-1.5 py-0.5 font-mono text-xs whitespace-nowrap",
  {
    variants: {
      variant: {
        default: "bg-zinc-50 text-muted-foreground dark:bg-zinc-900",
        secondary: "border-transparent bg-secondary text-secondary-foreground",
        outline: "text-foreground",
        solid: "border-transparent bg-primary text-primary-foreground",
        destructive: "border-transparent bg-destructive/10 text-destructive",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  },
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return <span data-slot="badge" className={cn(badgeVariants({ variant }), className)} {...props} />;
}

export { badgeVariants };
