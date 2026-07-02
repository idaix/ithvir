import ReservationsDatatable from "@/features/dashboard-booking/reservations-datatable";
import { createFileRoute } from "@tanstack/react-router";
import { useDashboardHeader } from "../route";
import { useEffect } from "react";

export const Route = createFileRoute("/(protected)/dashboard/reservations/")({
  component: RouteComponent,
});

function RouteComponent() {
  const { setTitle } = useDashboardHeader();
  useEffect(() => {
    setTitle("My reservations");
  }, [setTitle]);
  return <ReservationsDatatable />;
}
