import { createFileRoute, Outlet } from "@tanstack/react-router";
import Layout from "@/components/layout/layout";

export const Route = createFileRoute("/(public)")({
	component: RouteComponent,
});

function RouteComponent() {
	return (
		<Layout>
			<Outlet />
		</Layout>
	);
}
