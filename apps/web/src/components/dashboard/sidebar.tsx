import { Link } from "@tanstack/react-router";
import type { Organization } from "better-auth/plugins";
import { AddCircle, Home, Settings, Ticket3, Wallpaper } from "reicon-react";
import {
	Sidebar,
	SidebarContent,
	SidebarFooter,
	SidebarGroup,
	SidebarHeader,
	SidebarMenu,
	SidebarMenuButton,
	SidebarMenuItem,
	SidebarRail,
} from "@/components/ui/sidebar";
import SidebarUserMenu from "./sidebar-user-menu";

const DashboardSidebar = ({ organization }: { organization: Organization }) => {
	const navMain = [
		{
			title: "Home",
			url: "/dashboard",
			exact: true,
			icon: Home,
		},
		{
			title: "Create Trip",
			url: "/dashboard/trips/create/new",
			exact: false,
			icon: AddCircle,
		},
		{
			title: "My Trips",
			url: "/dashboard/trips",
			exact: false,
			icon: Wallpaper,
		},
		{
			title: "Reservations",
			url: "/dashboard/reservations",
			exact: false,
			icon: Ticket3,
		},
		{
			title: "Settings",
			url: "/dashboard/settings",
			exact: false,
			icon: Settings,
		},
	];

	return (
		<Sidebar collapsible="icon" variant="inset">
			<SidebarHeader>
				<SidebarMenu>
					<SidebarMenuItem>
						<SidebarMenuButton
							size="lg"
							className="data-open:bg-sidebar-accent data-open:text-sidebar-accent-foreground"
						>
							<img
								className="h-full"
								src="/ithvir-full-circle.svg"
								alt="Ithvir LOGO"
							/>
							<div className="grid flex-1 text-left text-sm leading-tight">
								<span className="truncate font-medium">
									{organization.name}
								</span>
							</div>
						</SidebarMenuButton>
					</SidebarMenuItem>
				</SidebarMenu>
			</SidebarHeader>

			<SidebarContent>
				<SidebarGroup>
					<SidebarMenu>
						{navMain.map((item) => {
							const IconComponent = item.icon;
							return (
								<SidebarMenuItem key={item.url}>
									<SidebarMenuButton asChild tooltip={item.title}>
										<Link
											to={item.url}
											activeOptions={{ exact: item.exact }}
											activeProps={{
												className:
													"font-semibold text-sidebar-foreground bg-sidebar-accent",
											}}
										>
											{({ isActive }) => (
												<>
													<IconComponent
														className="h-5 w-5 stroke-[1.75]"
														weight={isActive ? "Filled" : "Outline"}
													/>
													<span>{item.title}</span>
												</>
											)}
										</Link>
									</SidebarMenuButton>
								</SidebarMenuItem>
							);
						})}
					</SidebarMenu>
				</SidebarGroup>
			</SidebarContent>

			<SidebarFooter>
				<SidebarMenu>
					<SidebarMenuItem>
						<SidebarUserMenu />
					</SidebarMenuItem>
				</SidebarMenu>
			</SidebarFooter>
			<SidebarRail />
		</Sidebar>
	);
};

export default DashboardSidebar;
