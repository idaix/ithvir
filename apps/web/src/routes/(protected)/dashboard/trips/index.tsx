import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { PlusIcon } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import DashboardContentLayout from "@/components/dashboard/layout";
import { EmptyTrip } from "@/features/trips/components/empty";
import TripCard from "@/features/trips/components/trip-card";
import { TripDetailSheet } from "@/features/trips/components/trip-sheet-detailed";
import {
	getTripStatsById,
	type TripSummaryWithStats,
} from "@/features/trips/type";
import { trpc } from "@/utils/trpc";
import { useDashboardHeader } from "../route";

export const Route = createFileRoute("/(protected)/dashboard/trips/")({
	component: RouteComponent,
});

function RouteComponent() {
	const queryClient = useQueryClient();
	const trips = useQuery(trpc.trip.getByOrganization.queryOptions());
	const stats = useQuery(trpc.trip.getDashboardStats.queryOptions());
	const { setTitle } = useDashboardHeader();

	const statsById = useMemo(() => getTripStatsById(stats.data), [stats.data]);

	const tripSummaries = useMemo(
		() =>
			(trips.data ?? []).map((trip) => ({
				...trip,
				stats: statsById.get(trip.id),
			})),
		[trips.data, statsById],
	);
	const isEmpty = !tripSummaries.length;

	const [selectedTrip, setSelectedTrip] = useState<TripSummaryWithStats | null>(
		null,
	);
	const [sheetOpen, setSheetOpen] = useState(false);

	const deleteMutation = useMutation(
		trpc.trip.archive.mutationOptions({
			onSuccess: () => {
				toast.success("Trip deleted");
				queryClient.invalidateQueries(
					trpc.trip.getByOrganization.queryOptions(),
				);
				queryClient.invalidateQueries(
					trpc.trip.getDashboardStats.queryOptions(),
				);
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

	const handleCardClick = (trip: TripSummaryWithStats) => {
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
			<div className="mb-6 flex items-center justify-between">
				<p className="text-muted-foreground text-sm">
					{tripSummaries.length} trip{tripSummaries.length !== 1 ? "s" : ""}{" "}
					created
				</p>

				<Link
					to="/dashboard/trips/create/$tripId"
					params={{ tripId: "new" }}
					className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2 font-semibold text-primary-foreground text-sm shadow-sm transition-colors duration-200 hover:bg-primary/90"
				>
					<PlusIcon className="size-4" />
					<span className="hidden sm:inline">New trip</span>
					<span className="sm:hidden">New</span>
				</Link>
			</div>

			{/* Empty state */}
			{isEmpty && !trips.isLoading && <EmptyTrip />}

			{/* Grid */}
			{!isEmpty && (
				<div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
					{/* Add new — dashed card */}
					<Link
						to="/dashboard/trips/create/$tripId"
						params={{ tripId: "new" }}
						className="group flex min-h-55 cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border-2 border-border border-dashed bg-muted/20 transition-all duration-200 hover:border-primary/60 hover:bg-muted/40"
					>
						<div className="flex size-10 items-center justify-center rounded-full bg-primary/10 transition-colors group-hover:bg-primary/20">
							<PlusIcon className="size-5 text-primary" />
						</div>
						<span className="font-semibold text-muted-foreground text-sm transition-colors group-hover:text-foreground">
							Add new trip
						</span>
					</Link>

					{/* Trip cards — no Link wrapper, click opens sheet */}
					{tripSummaries.map((trip) => (
						<button
							key={trip.id}
							type="button"
							onClick={() => handleCardClick(trip)}
							className="w-full rounded-2xl text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
						>
							<TripCard data={trip} />
						</button>
					))}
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
