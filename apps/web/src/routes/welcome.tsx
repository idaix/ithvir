import Logo from "@/components/logo";
import RegisterOrganizationForm from "@/components/register-organization-form";
import { authClient } from "@/lib/auth-client";
import { createFileRoute, redirect } from "@tanstack/react-router";
import { Check } from "lucide-react";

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

    // dx. comment this if you want to edit the welcome page
    if (session.data?.session.isMember) {
      redirect({
        to: "/dashboard",
        throw: true,
      });
    }
    return { session };
  },
});

function RouteComponent() {
  const { session } = Route.useRouteContext();

  return (
    <div className="mx-auto max-w-2xl w-full shadow-xl p-8 md:p-12">
      <Logo className="mx-auto" />
      {/* Header Section */}
      <div className="text-center mb-8">
        <h1 className="text-3xl md:text-4xl font-bold mb-3 text-primary">
          Welcome, {session.data?.user.name}
        </h1>
        <h2 className="text-xl md:text-2xl text-muted-foreground mb-4">
          Your travel business starts here
        </h2>
        <p className="text-lg leading-relaxed">
          One platform to manage your trips, clients, and bookings — all in one
          place
        </p>
      </div>
      {/* Value Proposition */}
      <div className="mb-8 p-6 bg-card/50 rounded-md">
        <p className="text-card-foreground mb-6 text-center">
          You're just one step away from turning your agency into a fully
          organized, digital business. Create your agency space and start
          managing trips the smart way.
        </p>
        <p className="text-center text-primary font-medium mb-4">
          No paperwork. No confusion. Just clarity.
        </p>
      </div>
      {/* Trust Bullets */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-8">
        <div className="flex items-start gap-3">
          <Check className="w-5 h-5 text-green-600 shrink-0 mt-0.5" />
          <span className="text-muted-foreground">
            Manage trips and reservations easily
          </span>
        </div>
        <div className="flex items-start gap-3">
          <Check className="w-5 h-5 text-green-600 shrink-0 mt-0.5" />
          <span className="text-muted-foreground">
            Keep track of clients by phone number
          </span>
        </div>
        <div className="flex items-start gap-3">
          <Check className="w-5 h-5 text-green-600 shrink-0 mt-0.5" />
          <span className="text-muted-foreground">
            Publish trips and accept bookings faster
          </span>
        </div>
        <div className="flex items-start gap-3">
          <Check className="w-5 h-5 text-green-600 shrink-0 mt-0.5" />
          <span className="text-muted-foreground">
            Built for Algerian travel agencies
          </span>
        </div>
      </div>
      {/* Form Section */}
      <div className="relative border-t border border-primary rounded-md p-8">
        <p className="absolute top-2 right-2 bg-primary/10 rounded-md py-1 px-5 text-green-500 w-fit text-sm rotate-6">
          It's Free
        </p>
        <RegisterOrganizationForm />
      </div>
      {/* Footer Note */}
      <p className="text-center text-sm text-muted-foreground mt-6">
        You're in control — all settings can be updated later from your
        dashboard.
      </p>
    </div>
  );
}
