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

export function SettingsNavbar() {
  return (
    <Frame className="bg-card w-fit p-1">
      <NavigationMenu>
        <NavigationMenuList className="gap-1">
          <NavigationMenuItem>
            <NavigationMenuLink
              render={
                <Link
                  to="/dashboard/settings"
                  activeOptions={{ exact: true }}
                  className={navigationMenuTriggerStyle()}
                  activeProps={{
                    className: cn(
                      navigationMenuTriggerStyle(),
                      "bg-accent text-accent-foreground",
                    ),
                  }}
                >
                  Agency Settings
                </Link>
              }
            />
          </NavigationMenuItem>

          <NavigationMenuItem>
            <NavigationMenuLink
              render={
                <Link
                  to="/dashboard/settings/$path"
                  params={{
                    path: "account",
                  }}
                  className={navigationMenuTriggerStyle()}
                  activeProps={{
                    className: cn(
                      navigationMenuTriggerStyle(),
                      "bg-accent text-accent-foreground",
                    ),
                  }}
                >
                  Account settings
                </Link>
              }
            />
          </NavigationMenuItem>
        </NavigationMenuList>
      </NavigationMenu>
    </Frame>
  );
}
