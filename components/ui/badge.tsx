import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium transition-colors",
  {
    variants: {
      variant: {
        glass:
          "border-white/25 bg-white/20 text-slate-800 backdrop-blur-sm dark:border-white/15 dark:bg-white/10 dark:text-white",
        cyan:
          "border-cyan-400/30 bg-cyan-400/15 text-cyan-700 dark:text-cyan-200",
        success:
          "border-emerald-400/30 bg-emerald-400/15 text-emerald-700 dark:text-emerald-200",
        warning:
          "border-amber-400/30 bg-amber-400/15 text-amber-700 dark:text-amber-200",
        danger: "border-red-400/30 bg-red-400/15 text-red-700 dark:text-red-200",
      },
    },
    defaultVariants: {
      variant: "glass",
    },
  },
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return (
    <div className={cn(badgeVariants({ variant }), className)} {...props} />
  );
}

export { Badge, badgeVariants };
