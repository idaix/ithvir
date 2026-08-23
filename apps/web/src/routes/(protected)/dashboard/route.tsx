import { createFileRoute, Outlet } from "@tanstack/react-router";
import {
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar";
import DashboardSidebar from "@/components/dashboard/sidebar";
import { authClient } from "@/lib/auth-client";
import { createContext, useContext, useState } from "react";

export const Route = createFileRoute("/(protected)/dashboard")({
  component: RouteComponent,
});

export const DashboardHeaderContext = createContext<{
  title: React.ReactNode;
  setTitle: (title: React.ReactNode) => void;
} | null>(null);

export function useDashboardHeader() {
  const context = useContext(DashboardHeaderContext);
  if (!context) {
    throw new Error(
      "useDashboardHeader must be used within a DashboardHeaderContext.Provider",
    );
  }
  return context;
}

function RouteComponent() {
  const { session } = Route.useRouteContext();
  const [title, setTitle] = useState<React.ReactNode>(
    `Welcome ${session.data?.user?.name || ""}`,
  );

  const { data: organizations } = authClient.useListOrganizations();

  if (!organizations) {
    return null;
  }

  return (
    <DashboardHeaderContext.Provider value={{ title, setTitle }}>
      <SidebarProvider>
        <DashboardSidebar organization={organizations[0]} />
        <SidebarInset className="overflow-hidden h-[calc(100svh-1rem)]">
          <header className="flex h-10 shrink-0 items-center gap-2 border-b">
            <div className="flex items-center gap-2 px-4">
              <SidebarTrigger className="-ml-1" />{" "}
              <span className="text-muted-foreground font-medium">{title}</span>
            </div>
          </header>

          <main className="overflow-y-auto">
            <div className="container mx-auto">
              <Outlet />
            </div>
          </main>
        </SidebarInset>
      </SidebarProvider>
    </DashboardHeaderContext.Provider>
  );
}
