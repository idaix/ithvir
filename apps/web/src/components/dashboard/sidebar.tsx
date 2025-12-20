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
import { TerminalSquareIcon, Settings2Icon } from "lucide-react";
import Logo from "@/components/logo";
import SidebarUserMenu from "./sidebar-user-menu";
import { Link } from "@tanstack/react-router";

const DashboardSidebar = () => {
  const data = {
    navMain: [
      {
        title: "Dashboard",
        url: "/dashboard",
        icon: <TerminalSquareIcon />,
      },
      {
        title: "Trips",
        url: "/dashboard/trips",
        icon: <TerminalSquareIcon />,
      },
      {
        title: "Settings",
        url: "/dashboard/settings",
        icon: <Settings2Icon />,
      },
    ],
  };

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              size="lg"
              className="data-open:bg-sidebar-accent data-open:text-sidebar-accent-foreground"
            >
              <Logo className="w-14" />
              <div className="grid flex-1 text-left text-sm leading-tight">
                <span className="truncate font-medium">Organization Name</span>
              </div>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup>
          <SidebarMenu>
            {data.navMain.map((item) => (
              <SidebarMenuItem>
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
