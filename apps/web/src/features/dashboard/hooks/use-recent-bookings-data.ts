import { useQuery } from "@tanstack/react-query";
import { trpc } from "@/utils/trpc";

export function useRecentBookingsData() {
	const bookings = useQuery(trpc.booking.listByOrganization.queryOptions());

	return {
		bookings: bookings.data ?? [],
		isLoading: bookings.isPending,
	};
}
