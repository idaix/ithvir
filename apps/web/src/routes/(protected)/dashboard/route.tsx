import { createFileRoute, Outlet } from "@tanstack/react-router";
import {
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar";
import DashboardSidebar from "@/components/dashboard/sidebar";
import { authClient } from "@/lib/auth-client";

export const Route = createFileRoute("/(protected)/dashboard")({
  component: RouteComponent,
});

function RouteComponent() {
  const { session } = Route.useRouteContext();

  const { data: organizations } = authClient.useListOrganizations();

  if (!organizations) {
    return null;
  }

  return (
    <SidebarProvider>
      <DashboardSidebar organization={organizations[0]} />
      <SidebarInset>
        <header className="flex h-10 shrink-0 items-center gap-2 border-b transition-[width,height] ease-linear group-has-data-[collapsible=icon]/sidebar-wrapper:h-12">
          <div className="flex items-center gap-2 px-4">
            <SidebarTrigger className="-ml-1" />{" "}
            <span className="text-muted-foreground">
              Welcome {session.data?.user.name}
            </span>
          </div>
        </header>

        <div className="flex-1 overflow-auto bg-muted/50">
          <Outlet />
        </div>
      </SidebarInset>
    </SidebarProvider>
  );
}
