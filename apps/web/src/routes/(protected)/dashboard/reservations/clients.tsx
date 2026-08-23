import { createFileRoute } from "@tanstack/react-router";
import { useDashboardHeader } from "../route";
import { useEffect } from "react";
import ClientsDataTablePage from "@/features/dashboard-booking/clients-datatable";

export const Route = createFileRoute(
  "/(protected)/dashboard/reservations/clients",
)({
  component: RouteComponent,
});

function RouteComponent() {
  const { setTitle } = useDashboardHeader();
  useEffect(() => {
    setTitle("My Clients");
  }, [setTitle]);
  return <ClientsDataTablePage />;
}
