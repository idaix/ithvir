// import { createFileRoute } from '@tanstack/react-router'

// export const Route = createFileRoute('/(public)/auth/$path')({
//   component: RouteComponent,
// })

// function RouteComponent() {
//   return <div>Hello "/(public)/auth/$path"!</div>
// }

import { viewPaths } from "@better-auth-ui/core";
import { createFileRoute, redirect } from "@tanstack/react-router";

import { Auth } from "@/components/auth/auth";
import { magicLinkPlugin } from "@/lib/auth/magic-link-plugin";

const validAuthPathSegments = new Set([
  ...Object.values(viewPaths.auth),
  magicLinkPlugin().viewPaths.auth.magicLink,
]);

export const Route = createFileRoute("/(public)/auth/$path")({
  beforeLoad({ params: { path } }) {
    if (!validAuthPathSegments.has(path)) {
      throw redirect({ to: "/" });
    }
  },
  component: AuthPage,
});

function AuthPage() {
  const { path } = Route.useParams();

  return (
    <div className="flex justify-center my-auto p-4 md:p-6">
      <Auth path={path} />
    </div>
  );
}
