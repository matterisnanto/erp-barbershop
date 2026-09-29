import type { ReactNode } from "react";

import { Header } from "@/components/layout/header";
import { Sidebar } from "@/components/layout/sidebar";
import { ClientProviders } from "@/components/providers/client-providers";
import { PinPolicyProvider } from "@/lib/pin-policy/hooks";
import { WorkspaceProvider } from "@/components/providers/workspace-provider";
import { getSessionContext } from "@/lib/auth/session";
import { branches as demoBranches, currentUser } from "@/lib/mock-data";
import type { DataSource, WorkspaceUser } from "@/lib/types/workspace";

/**
 * Main dashboard shell: frosted sidebar, sticky glass header and the
 * scrollable content area shared by every ERP module.
 *
 * The layout resolves the Supabase session server-side and falls back to the
 * demo fixtures when the backend is not configured (or the user is signed out),
 * so the shell is always renderable.
 */
export default async function DashboardLayout({
  children,
}: {
  children: ReactNode;
}) {
  const session = await getSessionContext();

  const user: WorkspaceUser = session?.user ?? currentUser;
  const branches = session?.branches.length ? session.branches : demoBranches;
  const dataSource: DataSource = session ? "supabase" : "demo";

  return (
    <ClientProviders>
      <PinPolicyProvider>
        <WorkspaceProvider user={user} branches={branches} dataSource={dataSource}>
          <div className="mx-auto flex min-h-screen w-full max-w-[1800px] gap-3 sm:gap-4 p-3 sm:p-4 overflow-x-hidden">
            <Sidebar />
            <div className="flex min-w-0 flex-1 flex-col gap-4">
              <Header />
              <main className="flex-1 pb-6">{children}</main>
            </div>
          </div>
        </WorkspaceProvider>
      </PinPolicyProvider>
    </ClientProviders>
  );
}
