import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { PlusIcon } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import DashboardContentLayout from "@/components/dashboard/layout";
import { EmptyTrip } from "@/features/trips/components/empty";
import TripCard from "@/features/trips/components/trip-card";
import { TripDetailSheet } from "@/features/trips/components/trip-sheet-detailed";
import type {
	TripCalendarOverview,
	TripSummaryWithCalendar,
} from "@/features/trips/type";
import { trpc } from "@/utils/trpc";
import { useDashboardHeader } from "../route";
import Header from "./-components/header";

export const Route = createFileRoute("/(protected)/dashboard/trips/")({
	component: RouteComponent,
});

function RouteComponent() {
	const queryClient = useQueryClient();
	const trips = useQuery(trpc.trip.getByOrganization.queryOptions());
	const calendarOv = useQuery(trpc.trip.getCalendarOv.queryOptions());

	const { setTitle } = useDashboardHeader();

	// getCalendarOv now returns one row PER CALENDAR, not one row per trip —
	// a trip with several active/upcoming calendars appears multiple times.
	// Group by tripId into arrays so no calendar gets silently dropped.
	const overviewsByTripId = useMemo(() => {
		const map = new Map<string, TripCalendarOverview[]>();
		for (const row of calendarOv.data ?? []) {
			const existing = map.get(row.tripId);
			if (existing) {
				existing.push(row);
			} else {
				map.set(row.tripId, [row]);
			}
		}
		return map;
	}, [calendarOv.data]);

	const tripSummaries = useMemo(
		() =>
			(trips.data ?? []).map((trip) => ({
				...trip,
				// Array of every live/upcoming calendar for this trip (possibly empty).
				overviews: overviewsByTripId.get(trip.id) ?? [],
			})) satisfies TripSummaryWithCalendar[],
		[trips.data, overviewsByTripId],
	);
	const isEmpty = !tripSummaries.length;

	const [selectedTrip, setSelectedTrip] =
		useState<TripSummaryWithCalendar | null>(null);
	const [sheetOpen, setSheetOpen] = useState(false);

	const deleteMutation = useMutation(
		trpc.trip.archive.mutationOptions({
			onSuccess: () => {
				toast.success("Trip deleted");
				queryClient.invalidateQueries(
					trpc.trip.getByOrganization.queryOptions(),
				);
				queryClient.invalidateQueries(trpc.trip.getCalendarOv.queryOptions());
				setSelectedTrip(null);
				setSheetOpen(false);
			},

			onError: (error) => {
				toast.error(error.message);
			},
		}),
	);

	useEffect(() => {
		setTitle("My Trips");
	}, [setTitle]);

	const handleCardClick = (trip: TripSummaryWithCalendar) => {
		setSelectedTrip(trip);
		setSheetOpen(true);
	};

	const handleSheetOpenChange = (open: boolean) => {
		setSheetOpen(open);
		if (!open) setSelectedTrip(null);
	};

	return (
		<DashboardContentLayout>
			{/* Page header */}
			<Header length={tripSummaries.length} />
			{/* Empty state */}
			{isEmpty && !trips.isLoading && <EmptyTrip />}

			{/* results */}
			{!isEmpty && (
				<div className="grid auto-rows-fr grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
					{/* Trip cards — no Link wrapper, click opens sheet */}
					{tripSummaries.map((trip) => (
						<button
							key={trip.id}
							type="button"
							className="[all:unset]"
							onClick={() => handleCardClick(trip)}
						>
							<TripCard data={trip} />
						</button>
					))}

					{/* Add new — dashed card */}
					<Link
						to="/dashboard/trips/create/$tripId"
						params={{ tripId: "new" }}
						className="group col-span-1 flex min-h-55 cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border-2 border-border border-dashed bg-muted/20 transition-all duration-200 hover:border-muted-foreground hover:bg-muted/40"
					>
						<div className="flex size-10 items-center justify-center rounded-full bg-muted/75">
							<PlusIcon className="size-5 text-muted-foreground" />
						</div>
						<span className="font-semibold text-muted-foreground text-sm transition-colors group-hover:text-foreground">
							Add New Activity
						</span>
					</Link>
				</div>
			)}

			{/* Loading skeleton */}
			{trips.isLoading && (
				<div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
					{["skeleton-1", "skeleton-2", "skeleton-3"].map((skeletonId) => (
						<div
							key={skeletonId}
							className="animate-pulse overflow-hidden rounded-2xl border border-border"
						>
							<div className="h-44 bg-muted" />
							<div className="flex flex-col gap-2 p-4">
								<div className="h-3.5 w-3/4 rounded-full bg-muted" />
								<div className="h-3.5 w-1/2 rounded-full bg-muted" />
								<div className="flex items-center justify-between">
									<div className="h-3.5 w-20 rounded-full bg-muted" />
									<div className="h-3.5 w-12 rounded-full bg-muted" />
								</div>
							</div>
						</div>
					))}
				</div>
			)}

			{/* Detail sheet */}
			<TripDetailSheet
				trip={selectedTrip}
				open={sheetOpen}
				onOpenChange={handleSheetOpenChange}
				onDelete={(tripId) => deleteMutation.mutate({ tripId })}
				isDeleting={deleteMutation.isPending}
			/>
		</DashboardContentLayout>
	);
}
