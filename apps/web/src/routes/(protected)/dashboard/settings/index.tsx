import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowUpRightIcon } from "lucide-react";
import { useEffect } from "react";

import { Button } from "@/components/ui/button";

import { authClient } from "@/lib/auth-client";
import { useDashboardHeader } from "../route";
import { OrganizationSettings } from "@/components/auth/organization/organization-settings";
import {
  useActiveOrganization,
  type OrganizationAuthClient,
} from "@better-auth-ui/react";
import { ContactSettings } from "@/components/dashboard/settings/contact/contact-settings";

export const Route = createFileRoute("/(protected)/dashboard/settings/")({
  component: RouteComponent,
});

function RouteComponent() {
  const navigate = useNavigate();
  const { setTitle } = useDashboardHeader();

  const { data: activeOrganization } = useActiveOrganization(
    authClient as OrganizationAuthClient,
  );

  useEffect(() => {
    setTitle("Settings");
  }, [setTitle]);

  return (
    <div className="mx-auto max-w-2xl space-y-10 py-6">
      <div className="flex justify-end">
        {activeOrganization?.slug && (
          <Button
            variant="link"
            render={
              <Link
                to="/$providerId"
                params={{ providerId: activeOrganization.slug }}
              ></Link>
            }
          >
            View agency profile
            <ArrowUpRightIcon
              aria-hidden="true"
              className="in-[[data-slot=button]:hover]:translate-x-0.5 transition-transform"
            />
          </Button>
        )}
      </div>
      <OrganizationSettings />

      <ContactSettings />
      <SettingsFooter
        onSignOut={() => {
          authClient.signOut({
            fetchOptions: {
              onSuccess: () => {
                navigate({ to: "/" });
              },
            },
          });
        }}
      />
    </div>
  );
}

/* ─────────── Footer ─────────── */

function SettingsFooter({ onSignOut }: { onSignOut: () => void }) {
  return (
    <div className="pt-4 text-center">
      <p className="text-xs text-muted-foreground">
        Ithvir V1.0.0 ·{" "}
        <button
          onClick={onSignOut}
          className="underline transition-colors hover:text-foreground"
        >
          Sign out
        </button>
      </p>
    </div>
  );
}
