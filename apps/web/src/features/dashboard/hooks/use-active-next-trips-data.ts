import { useQuery } from "@tanstack/react-query";
import { trpc } from "@/utils/trpc";

export function useActiveNextTripsData() {
	const calendarOverview = useQuery(trpc.trip.getCalendarOv.queryOptions());

	return {
		trips: calendarOverview.data ?? [],
		isLoading: calendarOverview.isPending,
	};
}
