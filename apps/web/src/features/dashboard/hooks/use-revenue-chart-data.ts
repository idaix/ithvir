import { useQuery } from "@tanstack/react-query";
import {
	computeRevenueBreakdown,
	getMonthlyRevenue,
} from "@/features/dashboard";
import { trpc } from "@/utils/trpc";

export function useRevenueChartData() {
	const bookings = useQuery(trpc.booking.listByOrganization.queryOptions());
	const stats = useQuery(trpc.trip.getDashboardStats.queryOptions());

	const monthlyRevenue = getMonthlyRevenue(bookings.data ?? []);
	const breakdown = computeRevenueBreakdown(stats.data);

	const isLoading = bookings.isPending || stats.isPending;

	return { monthlyRevenue, breakdown, isLoading };
}
