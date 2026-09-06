import { useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useEffect } from "react";
import DashboardContentLayout from "@/components/dashboard/layout";
import { DotPattern } from "@/components/patterns/dot-pattern";
import { Card } from "@/components/ui/card";
import { ActiveNextTrips } from "@/features/dashboard/components/active-next-trips";
import { KpiStrip } from "@/features/dashboard/components/kpi-strip";
import { QuickActions } from "@/features/dashboard/components/quick-actions";
import { RecentBookings } from "@/features/dashboard/components/recent-bookings";
import { RevenueChart } from "@/features/dashboard/components/revenue-chart";
import { EmptyTrip } from "@/features/trips/components/empty";
import { getGreeting } from "@/utils/greeting";
import { trpc } from "@/utils/trpc";
import { useDashboardHeader } from "./route";

export const Route = createFileRoute("/(protected)/dashboard/detailed")({
	component: RouteComponent,
});

function RouteComponent() {
	const { session } = Route.useRouteContext();
	const { setTitle } = useDashboardHeader();

	const user = session.data?.user;
	const firstName = user?.name?.split(" ")[0] ?? "";

	const greeting = getGreeting();

	useEffect(() => {
		setTitle("Overview");
	}, [setTitle]);

	const trips = useQuery(trpc.trip.getByOrganizationBasic.queryOptions());

	// Only consider it empty if the fetch is done AND there's no data
	const isEmpty = !trips.isPending && !trips.data?.length;

	return (
		<DashboardContentLayout>
			<h1 className="font-sans text-lg tracking-tight">
				{greeting},{" "}
				<span className="font-normal font-serif italic">{firstName}</span>
			</h1>

			{isEmpty && (
				<Card className="overflow-hidden">
					<DotPattern glow={true} className="mx-auto my-auto h-[98%] w-[98%]" />
					<EmptyTrip />
				</Card>
			)}
			{!isEmpty && (
				<>
					<KpiStrip />

					<div className="grid auto-rows-min grid-cols-1 gap-4 lg:grid-cols-3">
						<div className="grid auto-rows-min grid-cols-1 gap-4 lg:col-span-2">
							<RevenueChart />
						</div>
						<div className="grid auto-rows-min grid-cols-1 gap-4">
							<ActiveNextTrips />
							<RecentBookings />
							<QuickActions />
						</div>
					</div>
				</>
			)}
		</DashboardContentLayout>
	);
}
