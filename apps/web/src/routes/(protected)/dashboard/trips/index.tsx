import DashboardContentLayout from "@/components/dashboard/layout";
import TripCard from "@/features/trips/components/trip-card";
import { trpc } from "@/utils/trpc";
import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { PlusIcon, MapIcon } from "lucide-react";
import { useEffect } from "react";
import { useDashboardHeader } from "../route";

export const Route = createFileRoute("/(protected)/dashboard/trips/")({
  component: RouteComponent,
});

function RouteComponent() {
  const trips = useQuery(trpc.trip.getByOrganization.queryOptions());
  const isEmpty = !trips.data?.length;
  const { setTitle } = useDashboardHeader();

  useEffect(() => {
    setTitle("My Trips");
  }, [setTitle]);

  return (
    <DashboardContentLayout>
      {/* Page header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground">
            My Trips
          </h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            {trips.data?.length ?? 0} trip{trips.data?.length !== 1 ? "s" : ""}{" "}
            created
          </p>
        </div>

        <Link
          to="/dashboard/trips/create/$tripId"
          params={{ tripId: "new" }}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary text-primary-foreground text-sm font-semibold hover:bg-primary/90 transition-colors duration-200 shadow-sm"
        >
          <PlusIcon className="size-4" />
          <span className="hidden sm:inline">New trip</span>
          <span className="sm:hidden">New</span>
        </Link>
      </div>

      {/* Empty state */}
      {isEmpty && !trips.isLoading && (
        <div className="flex flex-col items-center justify-center py-20 text-center border border-dashed border-border rounded-2xl bg-muted/30">
          <MapIcon className="size-10 text-muted-foreground/40 mb-4" />
          <p className="text-base font-semibold text-foreground">
            No trips yet
          </p>
          <p className="text-sm text-muted-foreground mt-1 mb-5 max-w-xs">
            Create your first trip and start building your travel experiences.
          </p>
          <Link
            to="/dashboard/trips/create/$tripId"
            params={{ tripId: "new" }}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary text-primary-foreground text-sm font-semibold hover:bg-primary/90 transition-colors"
          >
            <PlusIcon className="size-4" />
            Create a trip
          </Link>
        </div>
      )}

      {/* Grid */}
      {!isEmpty && (
        <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
          {/* Add new — dashed card */}
          <Link
            to="/dashboard/trips/create/$tripId"
            params={{ tripId: "new" }}
            className="group flex flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-border hover:border-primary/60 bg-muted/20 hover:bg-muted/40 min-h-[220px] transition-all duration-200 cursor-pointer"
          >
            <div className="size-10 rounded-full bg-primary/10 flex items-center justify-center group-hover:bg-primary/20 transition-colors">
              <PlusIcon className="size-5 text-primary" />
            </div>
            <span className="text-sm font-semibold text-muted-foreground group-hover:text-foreground transition-colors">
              Add new trip
            </span>
          </Link>

          {/* Trip cards */}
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
      )}

      {/* Loading skeleton */}
      {trips.isLoading && (
        <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <div
              key={i}
              className="rounded-2xl overflow-hidden border border-border animate-pulse"
            >
              <div className="h-44 bg-muted" />
              <div className="p-4 flex flex-col gap-2">
                <div className="h-3.5 w-3/4 bg-muted rounded-full" />
                <div className="h-3 w-1/2 bg-muted rounded-full" />
              </div>
            </div>
          ))}
        </div>
      )}
    </DashboardContentLayout>
  );
}
