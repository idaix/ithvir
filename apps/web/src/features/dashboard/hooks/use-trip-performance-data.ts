import { useQuery } from "@tanstack/react-query";
import { getTripPerformanceRows } from "@/features/dashboard";
import { trpc } from "@/utils/trpc";
import { useTitlesById } from "./use-titles-by-id";

export function useTripPerformanceData() {
	const stats = useQuery(trpc.trip.getDashboardStats.queryOptions());
	const { titlesById, isPending: tripsPending } = useTitlesById();

	const rows = getTripPerformanceRows(stats.data, titlesById);

	const isLoading = stats.isPending || tripsPending;

	return { rows, isLoading };
}
