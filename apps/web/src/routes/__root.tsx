import type { QueryClient } from "@tanstack/react-query";
import {
  createRootRouteWithContext,
  HeadContent,
  Link,
  Outlet,
  useNavigate,
} from "@tanstack/react-router";
import { ThemeProvider, useTheme } from "@/components/theme-provider";
import { Toaster } from "@/components/ui/sonner";
import type { trpc } from "@/utils/trpc";
import "../index.css";
import { AuthProvider } from "@/components/auth/auth-provider";
import { authClient } from "@/lib/auth-client";
import { themePlugin } from "@/lib/auth/theme-plugin";
import { multiSessionPlugin } from "@/lib/auth/multi-session-plugin";
import { deleteUserPlugin } from "@/lib/auth/delete-user-plugin";
import { organizationPlugin } from "@better-auth-ui/core/plugins";

export interface RouterAppContext {
  trpc: typeof trpc;
  queryClient: QueryClient;
}

export const Route = createRootRouteWithContext<RouterAppContext>()({
  component: RootComponent,
  head: () => ({
    meta: [
      {
        title: "ithvir, The Trip Manager",
      },
      {
        name: "description",
        content:
          "Manage your trips like a pro with Ithvir Trips — fly smarter, travel freer.",
      },
    ],
    links: [
      {
        rel: "icon",
        href: "/favicon.ico",
      },
    ],
  }),
});

function RootComponent() {
  const navigate = useNavigate();
  // const { slug } = useParams({ strict: false });
  return (
    <>
      <HeadContent />

      <ThemeProvider
        attribute="class"
        defaultTheme="dark"
        disableTransitionOnChange
        storageKey="vite-ui-theme"
      >
        <AuthProvider
          authClient={authClient}
          redirectTo="/dashboard"
          emailAndPassword={{ requireEmailVerification: false }}
          navigate={navigate}
          basePaths={{ settings: "/dashboard/settings" }}
          plugins={[
            themePlugin({ useTheme }),
            // multiSessionPlugin(),
            deleteUserPlugin(),
            organizationPlugin(),
          ]}
          Link={({ href, ...props }) => <Link to={href} {...props} />}
        >
          <Outlet />
          <Toaster position="top-right" />
        </AuthProvider>
      </ThemeProvider>
      {/* <TanStackRouterDevtools position="top-right" /> */}
      {/* <ReactQueryDevtools position="bottom" buttonPosition="bottom-right" /> */}
    </>
  );
}
