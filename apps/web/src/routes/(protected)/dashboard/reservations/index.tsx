import { createFileRoute } from "@tanstack/react-router";
import { useEffect } from "react";
import ReservationsDatatable from "@/features/dashboard-booking/reservations-datatable";
import { useDashboardHeader } from "../route";

export const Route = createFileRoute("/(protected)/dashboard/reservations/")({
	validateSearch: (search: Record<string, unknown>) => ({
		tripId: typeof search.tripId === "string" ? search.tripId : undefined,
	}),
	component: RouteComponent,
});

function RouteComponent() {
	const { setTitle } = useDashboardHeader();
	const { tripId } = Route.useSearch();
	useEffect(() => {
		setTitle("My reservations");
	}, [setTitle]);
	return <ReservationsDatatable tripId={tripId} />;
}
