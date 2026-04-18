import DashboardContentLayout from "@/components/dashboard/layout";
import { Button } from "@/components/ui/button";
import TripCard from "@/features/trips/components/trip-card";
import { trpc } from "@/utils/trpc";
import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { PlusIcon } from "lucide-react";

export const Route = createFileRoute("/(protected)/dashboard/trips/")({
  component: RouteComponent,
});

function RouteComponent() {
  const trips = useQuery(trpc.trip.getByOrganization.queryOptions());
  return (
    <DashboardContentLayout>
      <div className="grid gap-3 grid-cols-3">
        <Button
          render={
            <Link
              to="/dashboard/trips/create/$tripId"
              params={{ tripId: "new" }}
            />
          }
          className="min-h-full"
        >
          <PlusIcon className="ms-2 h-4 w-4" />
          Add new trip
        </Button>
        {trips.data?.map((trip) => (
          <Link
            key={trip.id}
            to="/dashboard/trips/create/$tripId"
            params={{ tripId: trip.id }}
          >
            <TripCard data={trip} />
          </Link>
        ))}
      </div>
    </DashboardContentLayout>
  );
}
