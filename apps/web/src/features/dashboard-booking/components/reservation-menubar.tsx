import { Frame } from "@/components/ui/frame";
import {
  NavigationMenu,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  navigationMenuTriggerStyle,
} from "@/components/ui/navigation-menu";
import { Link } from "@tanstack/react-router";
import { cn } from "@/lib/utils";

export function ReservationMenubar() {
  return (
    <Frame className="bg-card w-fit p-1">
      <NavigationMenu>
        <NavigationMenuList className="gap-1">
          <NavigationMenuItem>
            <NavigationMenuLink
              render={
                <Link
                  to="/dashboard/reservations"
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
