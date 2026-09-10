import { createFileRoute } from "@tanstack/react-router";
import { useEffect } from "react";
import ReservationsDatatable from "@/features/dashboard-booking/reservations-datatable";
import { useDashboardHeader } from "../route";

const VALID_STATUSES = [
	"PENDING",
	"CONFIRMED",
	"CANCELLED",
	"REJECTED",
] as const;
const VALID_SOURCES = ["SYSTEM", "AGENT"] as const;

type ReservationSearch = {
	tripId?: string;
	status?: (typeof VALID_STATUSES)[number];
	source?: (typeof VALID_SOURCES)[number];
	from?: string;
	to?: string;
};

export const Route = createFileRoute("/(protected)/dashboard/reservations/")({
	validateSearch: (search: Record<string, unknown>): ReservationSearch => {
		const result: ReservationSearch = {};
		if (typeof search.tripId === "string" && search.tripId)
			result.tripId = search.tripId;
		if (
			typeof search.status === "string" &&
			(VALID_STATUSES as readonly string[]).includes(search.status)
		)
			result.status = search.status as (typeof VALID_STATUSES)[number];
		if (
			typeof search.source === "string" &&
			(VALID_SOURCES as readonly string[]).includes(search.source)
		)
			result.source = search.source as (typeof VALID_SOURCES)[number];
		if (typeof search.from === "string" && search.from)
			result.from = search.from;
		if (typeof search.to === "string" && search.to) result.to = search.to;
		return result;
	},
	component: RouteComponent,
});

function RouteComponent() {
	const { setTitle } = useDashboardHeader();
	const search = Route.useSearch();
	useEffect(() => {
		setTitle("My reservations");
	}, [setTitle]);
	return (
		<ReservationsDatatable
			tripId={search.tripId}
			status={search.status}
			source={search.source}
			createdAtFrom={search.from}
			createdAtTo={search.to}
		/>
	);
}
