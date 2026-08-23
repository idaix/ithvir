import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { authClient } from "@/lib/auth-client";

export const Route = createFileRoute("/(protected)")({
  component: RouteComponent,
  beforeLoad: async () => {
    // check user authentication (its a protected route)
    const session = await authClient.getSession();

    if (!session.data) {
      redirect({
        to: "/auth/$path",
        params: { path: "sign-in" },
        throw: true,
      });
    }

    // check if user is memeber at organization
    // => allow
    // return to welcome / to create organization

    if (!session.data?.session.isMember) {
      redirect({
        to: "/welcome", // or "/create-organization"
        throw: true,
      });
    }
    return { session };
  },
});

function RouteComponent() {
  const { session } = Route.useRouteContext();

  return <Outlet />;
}
