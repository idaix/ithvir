import { Button } from "@/components/ui/button";
import TripCard from "@/features/trips/components/trip-card";
import { trpc } from "@/utils/trpc";
import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";

export const Route = createFileRoute("/(protected)/dashboard/trips/")({
  component: RouteComponent,
});

function RouteComponent() {
  const trips = useQuery(trpc.trip.getAll.queryOptions());
  return (
    <div className="grid gap-3 grid-cols-3">
      <Button asChild className="h-full">
        <Link to="/dashboard/trips/create/$tripId" params={{ tripId: "new" }}>
          Add new trip
        </Link>
      </Button>
      {trips.data?.map((trip) => (
        <TripCard key={trip.id} data={trip} />
      ))}
    </div>
  );
}
