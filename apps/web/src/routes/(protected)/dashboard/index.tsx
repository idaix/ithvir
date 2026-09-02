import { useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo } from "react";
import DashboardContentLayout from "@/components/dashboard/layout";
import { DotPattern } from "@/components/patterns/dot-pattern";
import {
	Card,
	CardContent,
	CardFrame,
	CardFrameDescription,
	CardFrameHeader,
	CardFrameTitle,
	CardPanel,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from "@/components/ui/table";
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

function KpiSkeleton() {
	return (
		<div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
			{["s1", "s2", "s3", "s4"].map((id) => (
				<CardFrame key={id}>
					<CardFrameHeader>
						<CardFrameTitle>
							<div className="flex items-center gap-1.5">
								<Skeleton className="size-3.5 rounded-sm" />
								<Skeleton className="h-3 w-16" />
							</div>
						</CardFrameTitle>
					</CardFrameHeader>
					<Card>
						<CardPanel className="flex items-end">
							<div className="flex w-full flex-1 flex-col gap-1">
								<Skeleton className="h-7 w-28" />
								<Skeleton className="mt-0.5 h-3 w-16" />
							</div>
							{(id === "s2" || id === "s4") && (
								<Skeleton className="h-8 w-16 rounded-sm" />
							)}
						</CardPanel>
					</Card>
				</CardFrame>
			))}
		</div>
	);
}

function RevenueChartSkeleton() {
	return (
		<CardFrame>
			<CardFrameHeader>
				<div className="flex items-center gap-2">
					<Skeleton className="size-4 rounded-sm" />
					<Skeleton className="h-4 w-32" />
				</div>
				<CardFrameDescription>
					<Skeleton className="h-4 w-48" />
				</CardFrameDescription>
			</CardFrameHeader>
			<Card>
				<CardContent className="px-2 pt-4 sm:px-6 sm:pt-6">
					<div className="grid grid-cols-3 gap-2">
						<div className="flex flex-col gap-0.5">
							<Skeleton className="h-3 w-12" />
							<Skeleton className="h-4 w-20" />
						</div>
						<div className="flex flex-col gap-0.5">
							<Skeleton className="h-3 w-12" />
							<Skeleton className="h-4 w-16" />
						</div>
						<div className="flex flex-col gap-0.5">
							<Skeleton className="h-3 w-16" />
							<Skeleton className="h-4 w-20" />
						</div>
					</div>
					<Skeleton className="mt-4 h-56 w-full rounded-lg" />
				</CardContent>
			</Card>
		</CardFrame>
	);
}

function TripPerformanceSkeleton() {
	return (
		<CardFrame className="gap-0">
			<CardFrameHeader>
				<div className="flex items-center gap-2">
					<Skeleton className="size-4 rounded-sm" />
					<Skeleton className="h-4 w-32" />
				</div>
				<CardFrameDescription>
					<Skeleton className="h-4 w-64" />
				</CardFrameDescription>
			</CardFrameHeader>
			<Table variant="card">
				<TableHeader>
					<TableRow>
						<TableHead className="ps-6">
							<Skeleton className="h-3 w-10" />
						</TableHead>
						<TableHead>
							<Skeleton className="h-3 w-14" />
						</TableHead>
						<TableHead>
							<Skeleton className="h-3 w-16" />
						</TableHead>
						<TableHead>
							<Skeleton className="h-3 w-10" />
						</TableHead>
						<TableHead className="pe-6">
							<Skeleton className="h-3 w-24" />
						</TableHead>
					</TableRow>
				</TableHeader>
				<TableBody>
					{[1, 2, 3].map((i) => (
						<TableRow key={i}>
							<TableCell className="ps-6">
								<Skeleton className="h-4 w-36" />
							</TableCell>
							<TableCell>
								<Skeleton className="h-4 w-20" />
							</TableCell>
							<TableCell>
								<Skeleton className="h-4 w-24" />
							</TableCell>
							<TableCell>
								<Skeleton className="h-4 w-12" />
							</TableCell>
							<TableCell className="pe-6">
								<Skeleton className="h-4 w-28" />
							</TableCell>
						</TableRow>
					))}
				</TableBody>
			</Table>
		</CardFrame>
	);
}

function ActiveTripsSkeleton() {
	return (
		<CardFrame className="gap-0">
			<CardFrameHeader>
				<div className="flex items-center gap-2">
					<Skeleton className="size-4 rounded-sm" />
					<Skeleton className="h-4 w-28" />
				</div>
				<CardFrameDescription>
					<Skeleton className="h-4 w-36" />
				</CardFrameDescription>
			</CardFrameHeader>
			<Card className="gap-0 overflow-hidden">
				<CardContent className="p-0">
					<div className="divide-y divide-border/60">
						<div>
							<div className="bg-muted/50 px-5 py-1.5">
								<Skeleton className="h-2.5 w-16" />
							</div>
							<div className="divide-y divide-border/60">
								{[1, 2].map((i) => (
									<div
										key={i}
										className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-end sm:justify-between"
									>
										<div className="min-w-0 flex-1 space-y-1.5">
											<Skeleton className="h-4 w-32" />
											<Skeleton className="h-3 w-20" />
											<div className="space-y-1.5">
												<Skeleton className="h-3 w-24" />
												<Skeleton className="h-3 w-32" />
											</div>
										</div>
										<Skeleton className="h-5 w-14 shrink-0 rounded-full" />
									</div>
								))}
							</div>
						</div>
						<div>
							<div className="bg-muted/30 px-5 py-1.5">
								<Skeleton className="h-2.5 w-24" />
							</div>
							<div className="divide-y divide-border/60">
								{[1, 2].map((i) => (
									<div
										key={i}
										className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-end sm:justify-between"
									>
										<div className="min-w-0 flex-1 space-y-1.5">
											<Skeleton className="h-4 w-36" />
											<Skeleton className="h-3 w-20" />
											<div className="space-y-1.5">
												<Skeleton className="h-3 w-28" />
												<Skeleton className="h-3 w-36" />
											</div>
										</div>
										{i === 1 && (
											<Skeleton className="h-5 w-20 shrink-0 rounded-full" />
										)}
									</div>
								))}
							</div>
						</div>
					</div>
				</CardContent>
			</Card>
		</CardFrame>
	);
}

function RecentBookingsSkeleton() {
	return (
		<CardFrame className="gap-0">
			<CardFrameHeader>
				<div className="flex items-center gap-2">
					<Skeleton className="size-4 rounded-sm" />
					<Skeleton className="h-4 w-28" />
				</div>
				<CardFrameDescription>
					<Skeleton className="h-4 w-40" />
				</CardFrameDescription>
			</CardFrameHeader>
			<Card className="gap-0">
				<CardPanel className="p-0">
					<ul className="divide-y">
						{[1, 2, 3].map((i) => (
							<li
								key={i}
								className="flex items-center justify-between gap-3 px-6 py-3"
							>
								<div className="min-w-0 space-y-1">
									<Skeleton className="h-4 w-28" />
									<Skeleton className="h-3 w-36" />
									<Skeleton className="h-3 w-20" />
								</div>
								<div className="flex shrink-0 flex-col items-end gap-1">
									<Skeleton className="h-5 w-16 rounded-full" />
									<Skeleton className="h-3 w-10" />
								</div>
							</li>
						))}
					</ul>
				</CardPanel>
			</Card>
		</CardFrame>
	);
}

function QuickActionsSkeleton() {
	return (
		<div className="grid grid-cols-2 gap-1">
			<Skeleton className="h-10 w-full rounded-lg" />
			<Skeleton className="h-10 w-full rounded-lg" />
		</div>
	);
}

function routeSkeleton() {
	return (
		<>
			<KpiSkeleton />
			<div className="grid auto-rows-min grid-cols-1 gap-4 lg:grid-cols-3">
				<div className="grid auto-rows-min grid-cols-1 gap-4 lg:col-span-2">
					<RevenueChartSkeleton />
					<TripPerformanceSkeleton />
				</div>
				<div className="grid auto-rows-min grid-cols-1 gap-4">
					<ActiveTripsSkeleton />
					<RecentBookingsSkeleton />
					<QuickActionsSkeleton />
				</div>
			</div>
		</>
	);
}

function RouteComponent() {
	const { session } = Route.useRouteContext();
	const { setTitle } = useDashboardHeader();

	const user = session.data?.user;

	const greeting = useMemo(() => {
		const hour = new Date().getHours();
		if (hour < 12) return "Good morning";
		if (hour < 18) return "Good afternoon";
		return "Good evening";
	}, []);

	const firstName = useMemo(
		() => user?.name?.split(" ")[0] ?? "",
		[user?.name],
	);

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
			<h1>
				{greeting}
				{firstName && `, ${firstName}`}
			</h1>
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
