import { authClient } from "@/lib/auth-client";
import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/(protected)")({
  component: RouteComponent,
  beforeLoad: async () => {
    // check user authentication (its a protected route)
    const session = await authClient.getSession();

    if (!session.data) {
      redirect({
        to: "/auth",
        throw: true,
      });
    }

    // check if user is memeber at organization
    // => allow
    // return to welcome / to create organization

    const { data: organizations } = await authClient.organization.list({});
    if (!organizations || organizations.length === 0) {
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

  console.log("Welcome", session.data?.user.name);
  return <Outlet />;
}
