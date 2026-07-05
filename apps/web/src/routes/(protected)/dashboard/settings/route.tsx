import DashboardContentLayout from "@/components/dashboard/layout";
import { SettingsNavbar } from "@/components/dashboard/settings/navbar";
import { createFileRoute, Outlet } from "@tanstack/react-router";

export const Route = createFileRoute("/(protected)/dashboard/settings")({
  component: RouteComponent,
});

function RouteComponent() {
  return (
    <DashboardContentLayout>
      <SettingsNavbar />
      <Outlet />
    </DashboardContentLayout>
  );
}
