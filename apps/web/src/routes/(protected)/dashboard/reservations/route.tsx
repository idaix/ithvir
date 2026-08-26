import { createFileRoute, Outlet } from "@tanstack/react-router";
import DashboardContentLayout from "@/components/dashboard/layout";
import { ReservationMenubar } from "@/features/dashboard-booking/components/reservation-menubar";

export const Route = createFileRoute("/(protected)/dashboard/reservations")({
	component: RouteComponent,
});

function RouteComponent() {
	return (
		<DashboardContentLayout>
			<ReservationMenubar />
			<Outlet />
		</DashboardContentLayout>
	);
}
