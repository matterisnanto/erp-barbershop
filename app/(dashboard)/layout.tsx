import type { ReactNode } from "react";

import { Header } from "@/components/layout/header";
import { Sidebar } from "@/components/layout/sidebar";
import { BranchProvider } from "@/components/providers/branch-provider";

/**
 * Main dashboard shell: frosted sidebars, sticky glass header and the
 * scrollable content area shared by every ERP module.
 */
export default function DashboardLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <BranchProvider>
      <div className="mx-auto flex min-h-screen w-full max-w-[1800px] gap-4 p-3 sm:p-4">
        <Sidebar />
        <div className="flex min-w-0 flex-1 flex-col gap-4">
          <Header />
          <main className="flex-1 pb-6">{children}</main>
        </div>
      </div>
    </BranchProvider>
  );
}
