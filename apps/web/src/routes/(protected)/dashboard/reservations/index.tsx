import { createFileRoute } from "@tanstack/react-router";
import { useEffect } from "react";
import ReservationsDatatable from "@/features/dashboard-booking/reservations-datatable";
import { useDashboardHeader } from "../route";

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
