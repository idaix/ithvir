import DashboardContentLayout from "@/components/dashboard/layout";
import ReservationsDatatable from "@/features/dashboard-booking/reservations-datatable";
import { createFileRoute } from "@tanstack/react-router";
import { useDashboardHeader } from "../route";
import { useEffect } from "react";
import { ReservationMenubar } from "@/features/dashboard-booking/components/reservation-menubar";

export const Route = createFileRoute("/(protected)/dashboard/reservations/")({
  component: RouteComponent,
});

function RouteComponent() {
  const { setTitle } = useDashboardHeader();
  useEffect(() => {
    setTitle("My reservations");
  }, [setTitle]);
  return (
    <DashboardContentLayout>
      <ReservationMenubar />
      <ReservationsDatatable />
    </DashboardContentLayout>
  );
}
