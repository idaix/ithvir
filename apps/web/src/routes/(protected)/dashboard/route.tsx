import { createFileRoute, Link, Outlet } from "@tanstack/react-router";
import { createContext, useContext, useState } from "react";
import MobileBottomNav from "@/components/dashboard/mobile-navigation-menu";
import DashboardSidebar from "@/components/dashboard/sidebar";
import IthvirSVGLogo from "@/components/ithvir-logo";
import {
	SidebarInset,
	SidebarProvider,
	SidebarTrigger,
} from "@/components/ui/sidebar";
import { authClient } from "@/lib/auth-client";
export const Route = createFileRoute("/(protected)/dashboard")({
	component: RouteComponent,
});

export const DashboardHeaderContext = createContext<{
	title: React.ReactNode;
	setTitle: (title: React.ReactNode) => void;
} | null>(null);

export function useDashboardHeader() {
	const context = useContext(DashboardHeaderContext);
	if (!context) {
		throw new Error(
			"useDashboardHeader must be used within a DashboardHeaderContext.Provider",
		);
	}
	return context;
}

function RouteComponent() {
	const { session } = Route.useRouteContext();
	const [title, setTitle] = useState<React.ReactNode>(
		`Welcome ${session.data?.user?.name || ""}`,
	);

	const { data: organizations } = authClient.useListOrganizations();

	if (!organizations) {
		return null;
	}

	return (
		<DashboardHeaderContext.Provider value={{ title, setTitle }}>
			<SidebarProvider>
				<DashboardSidebar organization={organizations[0]} />
				<SidebarInset className="h-[calc(100svh-1rem)] overflow-hidden">
					<header className="grid h-10 shrink-0 grid-cols-3 items-center gap-2 border-b px-4">
						{/* Left section */}
						<div className="flex items-center gap-2">
							<SidebarTrigger className="-ml-1 hidden md:flex" />
							<span className="font-medium text-muted-foreground">{title}</span>
						</div>

						{/* Center section */}
						<Link to="/" className="flex justify-center md:hidden">
							<IthvirSVGLogo variant="primary" className="h-5" />
						</Link>

						{/* Right section (empty spacer to balance the grid) */}
						<div />
					</header>

					<main className="overflow-y-auto pb-20 md:pb-0">
						<div className="container mx-auto">
							<Outlet />
						</div>
					</main>
					<MobileBottomNav />
				</SidebarInset>
			</SidebarProvider>
		</DashboardHeaderContext.Provider>
	);
}
