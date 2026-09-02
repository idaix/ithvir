import { useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo } from "react";
import DashboardContentLayout from "@/components/dashboard/layout";
import { DotPattern } from "@/components/patterns/dot-pattern";
import { Card } from "@/components/ui/card";
import {
	computeBusinessPulse,
	computeRevenueBreakdown,
	getMonthlyBookings,
	getMonthlyRevenue,
	getTripPerformanceRows,
} from "@/features/dashboard";
import { ActiveNextTrips } from "@/features/dashboard/components/active-next-trips";
import { KpiStrip } from "@/features/dashboard/components/kpi-strip";
import { QuickActions } from "@/features/dashboard/components/quick-actions";
import { RecentBookings } from "@/features/dashboard/components/recent-bookings";
import { RevenueChart } from "@/features/dashboard/components/revenue-chart";
import { TripPerformance } from "@/features/dashboard/components/trip-performance";
import { EmptyTrip } from "@/features/trips/components/empty";
import { trpc } from "@/utils/trpc";
import { useDashboardHeader } from "./route";

export const Route = createFileRoute("/(protected)/dashboard/")({
	component: RouteComponent,
});

function routeSkeleton() {
	return (
		<div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
			<div className="grid auto-rows-min grid-cols-2 gap-4 lg:col-span-3 lg:grid-cols-4">
				{["s1", "s2", "s3", "s4"].map((id) => (
					<div
						key={id}
						className="animate-pulse rounded-2xl border border-border p-4"
					>
						<div className="mb-2 h-3 w-20 rounded-full bg-muted" />
						<div className="h-6 w-24 rounded-full bg-muted" />
						<div className="mt-2 h-3 w-16 rounded-full bg-muted" />
					</div>
				))}
			</div>
			<div className="grid auto-rows-min grid-cols-1 gap-4 lg:col-span-2">
				<div className="animate-pulse rounded-2xl border border-border" />
				<div className="animate-pulse rounded-2xl border border-border" />
			</div>
			<div className="grid auto-rows-min grid-cols-1 gap-4">
				<div className="animate-pulse rounded-2xl border border-border" />
				<div className="animate-pulse rounded-2xl border border-border" />
			</div>
		</div>
	);
}

function RouteComponent() {
	const { setTitle } = useDashboardHeader();

	useEffect(() => {
		setTitle("Overview");
	}, [setTitle]);

	const trips = useQuery(trpc.trip.getByOrganizationBasic.queryOptions());
	const stats = useQuery(trpc.trip.getDashboardStats.queryOptions());
	const calendarOverview = useQuery(trpc.trip.getCalendarOv.queryOptions());
	const bookings = useQuery(trpc.booking.listByOrganization.queryOptions());
	const monthlyViews = useQuery(trpc.trip.getMonthlyViews.queryOptions());

	const titlesById = useMemo(() => {
		const map = new Map<string, string>();
		for (const trip of trips.data ?? []) {
			map.set(trip.id, trip.title);
		}
		return map;
	}, [trips.data]);

	const pulse = useMemo(
		() => computeBusinessPulse(stats.data, titlesById),
		[stats.data, titlesById],
	);

	const monthlyRevenue = useMemo(
		() => getMonthlyRevenue(bookings.data ?? []),
		[bookings.data],
	);

	const revenueBreakdown = useMemo(
		() => computeRevenueBreakdown(stats.data),
		[stats.data],
	);

	const tripPerformanceRows = useMemo(
		() => getTripPerformanceRows(stats.data, titlesById),
		[stats.data, titlesById],
	);

	const monthlyBookings = useMemo(
		() => getMonthlyBookings(bookings.data ?? []),
		[bookings.data],
	);

	// Only consider it empty if the fetch is done AND there's no data
	const isEmpty = !trips.isPending && !trips.data?.length;
	const isLoading =
		trips.isPending ||
		stats.isPending ||
		calendarOverview.isPending ||
		bookings.isPending ||
		monthlyViews.isPending;

	return (
		<DashboardContentLayout>
			{isEmpty && (
				<Card className="overflow-hidden">
					<DotPattern glow={true} className="mx-auto my-auto h-[98%] w-[98%]" />
					<EmptyTrip />
				</Card>
			)}
			{!isEmpty && isLoading && routeSkeleton()}
			{!isEmpty && !isLoading && (
				<>
					<KpiStrip
						pulse={pulse}
						monthlyBookings={monthlyBookings}
						monthlyViews={monthlyViews.data}
					/>

					<div className="grid auto-rows-min grid-cols-1 gap-4 lg:grid-cols-3">
						<div className="grid auto-rows-min grid-cols-1 gap-4 lg:col-span-2">
							<RevenueChart
								data={monthlyRevenue}
								breakdown={revenueBreakdown}
							/>
							<TripPerformance rows={tripPerformanceRows} />
						</div>
						<div className="grid auto-rows-min grid-cols-1 gap-4">
							<ActiveNextTrips trips={calendarOverview.data ?? []} />
							<RecentBookings bookings={bookings.data ?? []} />
							<QuickActions />
						</div>
					</div>
				</>
			)}
		</DashboardContentLayout>
	);
}
