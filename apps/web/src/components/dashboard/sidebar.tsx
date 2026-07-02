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
import {
  Settings2Icon,
  TreePalmIcon,
  LayoutDashboardIcon,
  Pen,
  TicketsIcon,
} from "lucide-react";
import SidebarUserMenu from "./sidebar-user-menu";
import { Link } from "@tanstack/react-router";
import type { Organization } from "better-auth/plugins";

const DashboardSidebar = ({ organization }: { organization: Organization }) => {
  const data = {
    navMain: [
      {
        title: "Dashboard",
        url: "/dashboard",
        icon: <LayoutDashboardIcon />,
      },
      {
        title: "Create Trip",
        url: "/dashboard/trips/create/new",
        icon: <Pen />,
      },
      {
        title: "My Trips",
        url: "/dashboard/trips",
        icon: <TreePalmIcon />,
      },
      {
        title: "Reservations",
        url: "/dashboard/reservations",
        icon: <TicketsIcon />,
      },
      {
        title: "Settings",
        url: "/dashboard/settings",
        icon: <Settings2Icon />,
      },
    ],
  };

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
            {data.navMain.map((item, i) => (
              <SidebarMenuItem key={i}>
                <SidebarMenuButton asChild tooltip={item.title}>
                  <Link to={item.url}>
                    {item.icon}
                    <span>{item.title}</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
            ))}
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
