import RegisterOrganizationForm from "@/components/register-organization-form";
import { authClient } from "@/lib/auth-client";
import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/welcome")({
  component: RouteComponent,
  beforeLoad: async () => {
    const session = await authClient.getSession();

    if (!session.data) {
      redirect({
        to: "/auth",
        throw: true,
      });
    }
    return { session };
  },
});

function RouteComponent() {
  const { session } = Route.useRouteContext();

  return (
    <div>
      <p>Welcome {session.data?.user.name}</p>
      <p>Lets complete your registration</p>

      <RegisterOrganizationForm />
    </div>
  );
}
