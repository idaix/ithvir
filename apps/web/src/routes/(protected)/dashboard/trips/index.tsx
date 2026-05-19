import DashboardContentLayout from "@/components/dashboard/layout";
import TripCard from "@/features/trips/components/trip-card";
import { TripDetailSheet } from "@/features/trips/components/trip-sheet-detailed";
import type { TripSummary } from "@/features/trips/type";
import { trpc } from "@/utils/trpc";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { PlusIcon, MapIcon } from "lucide-react";
import { useEffect, useState } from "react";
import { useDashboardHeader } from "../route";
import { toast } from "sonner";

export const Route = createFileRoute("/(protected)/dashboard/trips/")({
  component: RouteComponent,
});

function RouteComponent() {
  const queryClient = useQueryClient();
  const trips = useQuery(trpc.trip.getByOrganization.queryOptions());
  const isEmpty = !trips.data?.length;
  const { setTitle } = useDashboardHeader();

  const [selectedTrip, setSelectedTrip] = useState<TripSummary | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);

  const deleteMutation = useMutation(
    trpc.trip.archive.mutationOptions({
      onSuccess: () => {
        toast.success("Trip deleted");
        queryClient.invalidateQueries(
          trpc.trip.getByOrganization.queryOptions(),
        );
        setSelectedTrip(null);
        setSheetOpen(false);
      },

      onError: (error) => {
        toast.error(error.message);
      },
    }),
  );

  useEffect(() => {
    setTitle("My Trips");
  }, [setTitle]);

  const handleCardClick = (trip: TripSummary) => {
    setSelectedTrip(trip);
    setSheetOpen(true);
  };

  const handleSheetOpenChange = (open: boolean) => {
    setSheetOpen(open);
    if (!open) setSelectedTrip(null);
  };

  return (
    <DashboardContentLayout>
      {/* Page header */}
      <div className="flex items-center justify-between mb-6">
        <p className="text-sm text-muted-foreground">
          {trips.data?.length ?? 0} trip{trips.data?.length !== 1 ? "s" : ""}{" "}
          created
        </p>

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

          {/* Trip cards — no Link wrapper, click opens sheet */}
          {trips.data?.map((trip) => (
            <div
              key={trip.id}
              role="button"
              tabIndex={0}
              onClick={() => handleCardClick(trip)}
              onKeyDown={(e) => e.key === "Enter" && handleCardClick(trip)}
              className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-2xl"
            >
              <TripCard data={trip} />
            </div>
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

      {/* Detail sheet */}
      <TripDetailSheet
        trip={selectedTrip}
        open={sheetOpen}
        onOpenChange={handleSheetOpenChange}
        onDelete={(tripId) => deleteMutation.mutate({ tripId })}
        isDeleting={deleteMutation.isPending}
      />
    </DashboardContentLayout>
  );
}
