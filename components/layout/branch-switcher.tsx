"use client";

import { Building2, Check, ChevronDown, MapPin } from "lucide-react";

import { useWorkspace } from "@/components/providers/workspace-provider";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";

interface BranchSwitcherProps {
  className?: string;
  compact?: boolean;
}

/** Header dropdown that switches the active branch for every branch-scoped view. */
export function BranchSwitcher({ className, compact }: BranchSwitcherProps) {
  const { branches, activeBranch, activeBranchId, setActiveBranchId } =
    useWorkspace();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        className={cn(
          compact
            ? "glass-button flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-muted/50 text-foreground transition-colors hover:bg-muted"
            : "glass-button flex h-11 max-w-[15rem] items-center gap-2 px-3 text-left",
          className,
        )}
      >
        {compact ? (
          <Building2 className="h-4 w-4" />
        ) : (
          <>
            <span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-gradient-to-br from-cyan-400/80 to-blue-600/80">
              <Building2 className="h-3.5 w-3.5 text-white" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-xs font-semibold text-slate-900 dark:text-white">
                {activeBranch.name}
              </span>
              <span className="block truncate text-[10px] text-slate-600 dark:text-slate-300/80">
                {activeBranch.city}
              </span>
            </span>
            <ChevronDown className="h-4 w-4 shrink-0 text-slate-700 dark:text-white" />
          </>
        )}
      </DropdownMenuTrigger>

      <DropdownMenuContent align="end" className="w-72">
        <DropdownMenuLabel>Pilih Cabang Aktif</DropdownMenuLabel>
        <DropdownMenuSeparator />
        {branches.map((branch) => {
          const isActive = branch.id === activeBranchId;

          return (
            <DropdownMenuItem
              key={branch.id}
              onSelect={() => setActiveBranchId(branch.id)}
              className="items-start gap-3"
            >
              <MapPin
                className={cn(
                  "mt-0.5 h-4 w-4 shrink-0",
                  isActive
                    ? "text-cyan-600 dark:text-cyan-300"
                    : "text-slate-500 dark:text-slate-400",
                )}
              />
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-2">
                  <span className="truncate text-sm font-medium">
                    {branch.name}
                  </span>
                  {branch.isOpen ? (
                    <Badge variant="success" className="px-1.5 py-0 text-[10px]">
                      Buka
                    </Badge>
                  ) : (
                    <Badge variant="warning" className="px-1.5 py-0 text-[10px]">
                      Tutup
                    </Badge>
                  )}
                </span>
                <span className="block truncate text-xs text-slate-600 dark:text-slate-400">
                  {branch.address}
                </span>
              </span>
              {isActive ? (
                <Check className="mt-0.5 h-4 w-4 shrink-0 text-cyan-600 dark:text-cyan-300" />
              ) : null}
            </DropdownMenuItem>
          );
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
