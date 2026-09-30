"use client";

import * as React from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

/* ------------------------------------------------------------------ */
/*  Lightweight Accordion built on React context (no Radix dep)       */
/* ------------------------------------------------------------------ */

interface AccordionCtxValue {
  isOpen: boolean;
  toggle: () => void;
}

const AccordionCtx = React.createContext<AccordionCtxValue>({
  isOpen: false,
  toggle: () => {},
});

/* ── Item ─────────────────────────────────────────────────────────── */

interface AccordionItemProps {
  children: React.ReactNode;
  defaultOpen?: boolean;
  className?: string;
}

function AccordionItem({ children, defaultOpen = false, className }: AccordionItemProps) {
  const [isOpen, setIsOpen] = React.useState(defaultOpen);
  const toggle = React.useCallback(() => setIsOpen((p) => !p), []);

  return (
    <AccordionCtx.Provider value={{ isOpen, toggle }}>
      <div
        className={cn(
          "overflow-hidden rounded-xl border border-white/15 bg-white/5 dark:bg-black/20",
          className,
        )}
      >
        {children}
      </div>
    </AccordionCtx.Provider>
  );
}

/* ── Trigger ──────────────────────────────────────────────────────── */

interface AccordionTriggerProps {
  children: React.ReactNode;
  badge?: React.ReactNode;
  className?: string;
}

function AccordionTrigger({ children, badge, className }: AccordionTriggerProps) {
  const { isOpen, toggle } = React.useContext(AccordionCtx);

  return (
    <button
      type="button"
      onClick={toggle}
      className={cn(
        "flex w-full items-center justify-between gap-2 p-3 text-left text-sm font-semibold text-slate-900 dark:text-white transition-colors hover:bg-white/5",
        className,
      )}
    >
      <span className="flex min-w-0 flex-1 items-center gap-2 truncate">{children}</span>
      {badge}
      <ChevronDown
        className={cn(
          "h-4 w-4 shrink-0 text-slate-500 transition-transform duration-200",
          isOpen && "rotate-180",
        )}
      />
    </button>
  );
}

/* ── Content ──────────────────────────────────────────────────────── */

interface AccordionContentProps {
  children: React.ReactNode;
  className?: string;
}

function AccordionContent({ children, className }: AccordionContentProps) {
  const { isOpen } = React.useContext(AccordionCtx);
  if (!isOpen) return null;
  return <div className={cn("px-3 pb-3", className)}>{children}</div>;
}

export { AccordionItem, AccordionTrigger, AccordionContent };