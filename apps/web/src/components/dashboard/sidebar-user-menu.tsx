import { useSidebar } from "@/components/ui/sidebar";
import { UserButton } from "../auth/user/user-button";

export default function SidebarUserMenu() {
	const { state, open } = useSidebar();

	// You can check if it's collapsed using state
	const isCollapsed = state === "collapsed";

	return <UserButton size={isCollapsed ? "icon" : "default"} />;
}
