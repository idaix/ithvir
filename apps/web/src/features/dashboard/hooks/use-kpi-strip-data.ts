import { useQuery } from "@tanstack/react-query";
import { computeBusinessPulse, getMonthlyBookings } from "@/features/dashboard";
import { trpc } from "@/utils/trpc";
import { useTitlesById } from "./use-titles-by-id";

export function useKpiStripData() {
	const stats = useQuery(trpc.trip.getDashboardStats.queryOptions());
	const bookings = useQuery(trpc.booking.listByOrganization.queryOptions());
	const monthlyViews = useQuery(trpc.trip.getMonthlyViews.queryOptions());
	const { titlesById } = useTitlesById();

	const pulse = computeBusinessPulse(stats.data, titlesById);
	const monthlyBookings = getMonthlyBookings(bookings.data ?? []);

	const isLoading =
		stats.isPending || bookings.isPending || monthlyViews.isPending;

	return { pulse, monthlyBookings, monthlyViews: monthlyViews.data, isLoading };
}
