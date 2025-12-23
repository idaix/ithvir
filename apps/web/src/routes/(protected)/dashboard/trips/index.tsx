import { Button } from "@/components/ui/button";
import { trpc } from "@/utils/trpc";
import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";

export const Route = createFileRoute("/(protected)/dashboard/trips/")({
  component: RouteComponent,
});

function RouteComponent() {
  const trips = useQuery(trpc.trip.getAll.queryOptions());
  return (
    <div>
      <Button asChild>
        <Link to="/dashboard/trips/create/$tripId" params={{ tripId: "new" }}>
          Add new trip
        </Link>
      </Button>
    </div>
  );
}
