import * as React from "react";

import { cn } from "@/lib/utils";

export type TextareaProps = React.TextareaHTMLAttributes<HTMLTextAreaElement>;

const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className, ...props }, ref) => (
    <textarea
      ref={ref}
      className={cn(
        "glass-input flex min-h-[96px] w-full px-4 py-3 text-sm text-slate-900 outline-none transition-colors placeholder:text-slate-500 disabled:cursor-not-allowed disabled:opacity-50 dark:text-white dark:placeholder:text-slate-400",
        className,
      )}
      {...props}
    />
  ),
);
Textarea.displayName = "Textarea";

export { Textarea };
