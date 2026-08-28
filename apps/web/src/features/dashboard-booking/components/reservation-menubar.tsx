import { Link } from "@tanstack/react-router";
import { Frame } from "@/components/ui/frame";
import {
	NavigationMenu,
	NavigationMenuItem,
	NavigationMenuLink,
	NavigationMenuList,
	navigationMenuTriggerStyle,
} from "@/components/ui/navigation-menu";
import { cn } from "@/lib/utils";

export function ReservationMenubar() {
	return (
		<Frame className="w-fit bg-card p-1">
			<NavigationMenu>
				<NavigationMenuList className="gap-1">
					<NavigationMenuItem>
						<NavigationMenuLink
							render={
								<Link
									to="/dashboard/reservations"
									search={{ tripId: undefined }}
									activeOptions={{ exact: true }}
									className={navigationMenuTriggerStyle()}
									activeProps={{
										className: cn(
											navigationMenuTriggerStyle(),
											"bg-accent text-accent-foreground",
										),
									}}
								>
									Overview
								</Link>
							}
						/>
					</NavigationMenuItem>

					<NavigationMenuItem>
						<NavigationMenuLink
							render={
								<Link
									to="/dashboard/reservations/clients"
									className={navigationMenuTriggerStyle()}
									activeProps={{
										className: cn(
											navigationMenuTriggerStyle(),
											"bg-accent text-accent-foreground",
										),
									}}
								>
									Clients
								</Link>
							}
						/>
					</NavigationMenuItem>
				</NavigationMenuList>
			</NavigationMenu>
		</Frame>
	);
}
