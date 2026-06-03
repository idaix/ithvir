import DashboardContentLayout from "@/components/dashboard/layout";
import ReservationsDatatable from "@/features/dashboard-booking/reservations-datatable";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/(protected)/dashboard/reservations/")({
  component: RouteComponent,
});

function RouteComponent() {
  return (
    <DashboardContentLayout>
      <ReservationsDatatable />
    </DashboardContentLayout>
  );
}
