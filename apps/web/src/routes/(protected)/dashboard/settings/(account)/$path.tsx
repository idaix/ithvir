import { viewPaths } from "@better-auth-ui/core";
import { ensureSession as ensureSessionClient } from "@better-auth-ui/react";
import { createFileRoute, notFound, redirect } from "@tanstack/react-router";

import { Settings } from "@/components/auth/settings/settings";
import { organizationPlugin } from "@/lib/auth/organization-plugin";
import { authClient } from "@/lib/auth-client";

const validSettingsPaths = [
  ...Object.values(viewPaths.settings),
  ...Object.values(organizationPlugin().viewPaths.settings),
];

export const Route = createFileRoute("/(protected)/dashboard/settings/(account)/$path")({
  async beforeLoad({ params, context, location }) {
    const { path } = params;

    if (!validSettingsPaths.includes(path)) {
      throw notFound();
    }

    // Client‑only session check – assumes `queryClient` is provided via router context
    const session = await ensureSessionClient(context.queryClient, authClient);

    if (!session) {
      throw redirect({
        to: "/auth/$path",
        params: { path: "sign-in" },
        search: { redirectTo: location.href },
      });
    }

    return { session };
  },
  component: RouteComponent,
});

function RouteComponent() {
  const { path } = Route.useParams();

  return (
    <div className="w-full max-w-3xl mx-auto p-4 md:p-6">
      <Settings path={path} />
    </div>
  );
}
