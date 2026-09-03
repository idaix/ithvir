import { useQuery } from "@tanstack/react-query";
import { useMemo } from "react";
import { trpc } from "@/utils/trpc";

export function useTitlesById() {
	const trips = useQuery(trpc.trip.getByOrganizationBasic.queryOptions());

	const titlesById = useMemo(() => {
		const map = new Map<string, string>();
		for (const trip of trips.data ?? []) {
			map.set(trip.id, trip.title);
		}
		return map;
	}, [trips.data]);

	return { titlesById, isPending: trips.isPending };
}
