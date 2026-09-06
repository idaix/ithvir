import { useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useEffect } from "react";
import DashboardContentLayout from "@/components/dashboard/layout";
import { DotPattern } from "@/components/patterns/dot-pattern";
import { Card } from "@/components/ui/card";
import { ActivityPulse, ActivityStories } from "@/features/dashboard";
import { QuickActions } from "@/features/dashboard/components/quick-actions";
import { RecentBookings } from "@/features/dashboard/components/recent-bookings";
import { RevenueChart } from "@/features/dashboard/components/revenue-chart";
import { EmptyTrip } from "@/features/trips/components/empty";
import { getGreeting } from "@/utils/greeting";
import { trpc } from "@/utils/trpc";
import { useDashboardHeader } from "./route";

export const Route = createFileRoute("/(protected)/dashboard/")({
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
				<div className="space-y-6">
					<ActivityStories hasInitialData={!isEmpty} />

					<ActivityPulse />

					<div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
						<div className="order-4 lg:order-1">
							<RevenueChart />
						</div>

						<div className="order-3 lg:order-2">
							<RecentBookings />
						</div>

						<div className="hidden lg:order-3 lg:block" />

						<div className="order-5 lg:order-4">
							<QuickActions />
						</div>
					</div>
				</div>
			)}
		</DashboardContentLayout>
	);
}
