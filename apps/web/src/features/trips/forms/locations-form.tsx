import { trpc } from "@/utils/trpc";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import z from "zod";
import {
  Dialog,
  DialogDescription,
  DialogPanel,
  DialogFooter,
  DialogHeader,
  DialogPopup,
  DialogTitle,
  DialogTrigger,
  DialogClose,
} from "@/components/ui/dialog";
import StepperAction from "./stepper-action";
import { useAppForm } from "./use-trip-form";
import { useStore } from "@tanstack/react-form";
import type { ITripForm } from "../type";
import { LocationPicker } from "@/components/location-picker";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import PointCard from "../components/point-card";
import { PlusIcon, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { Input } from "@/components/ui/input";
import { useState } from "react";
import { format } from "date-fns";
import { fr } from "date-fns/locale";

const formSchema = z.object({
  id: z.string().optional(),
  time: z.string(),
  location: z.object({
    id: z.string().optional(),
    city: z.string(),
    address: z.string(),
    longitude: z.number(),
    latitude: z.number(),
  }),
});

export function LocationsForm({ initialData }: ITripForm) {
  if (!initialData) return null;

  const queryClient = useQueryClient();

  const [dialogOpen, setDialogOpen] = useState(false);

  const upsert = useMutation(
    trpc.trip.upsertItinerary.mutationOptions({
      // 1 onMutate
      async onMutate(variables, context) {
        // 1.1 cancel in-flight queries
        // why: prevent race conditions.
        // if a refetch is happening right now,
        // we dont' want it to overwrite our ptimistic update.
        await queryClient.cancelQueries(
          trpc.trip.getById.queryFilter({ id: initialData.id }),
        );

        // 1.2 save a snapshot for rollabck
        const previousTrip = queryClient.getQueryData(
          trpc.trip.getById.queryKey({ id: initialData.id }),
        );

        // 1.3 create optimistic itinerary
        const tempId = `temp-${Date.now()}`;
        const optimisticItinerary = {
          id: tempId,
          name: variables.name,
          locationId: `temp-loc-${Date.now()}`,
          type: variables.type,
          time:
            variables.time instanceof Date
              ? variables.time.toISOString()
              : String(variables.time),
          description: variables.description ?? null,
          tripId: initialData.id,
          order: variables.order ?? 0,
          location: {
            ...variables.location,
            id: variables.location.id || `temp-loc-${Date.now()}`,
            longitude: String(variables.location.longitude),
            latitude: String(variables.location.latitude),
          },
        };

        // 1.4 optimistically update cash - append to array
        queryClient.setQueryData(
          trpc.trip.getById.queryKey({ id: initialData.id }),
          (oldData) => {
            if (!oldData) return oldData;

            return {
              ...oldData,
              itineraries: {
                ...oldData.itineraries,
                MEETING_POINT: [
                  ...oldData.itineraries.MEETING_POINT,
                  optimisticItinerary,
                ],
              },
            };
          },
        );

        return { previousTrip, tempId };
      },

      onSuccess(result, variables, context) {
        // result = the single itinerary your API returns (with real ID)

        // Replace temp item with real data from server
        queryClient.setQueryData(
          trpc.trip.getById.queryKey({ id: initialData.id }),
          (oldData) => {
            if (!oldData) return oldData;

            return {
              ...oldData,
              itineraries: {
                ...oldData.itineraries,
                MEETING_POINT: oldData.itineraries.MEETING_POINT.map((dest) =>
                  // Match by tempId and replace with server result
                  dest.id === context?.tempId
                    ? { ...result, isOptimistic: false } // Use server data
                    : dest,
                ),
              },
            };
          },
        );

        toast.success("Meeting point has been created", {
          description: `${format(result.time, "PPPp", { locale: fr })}`,
          position: "top-center",
        });
      },

      onError(error, variables, context) {
        // roleback, restore previous data
        if (context?.previousTrip) {
          queryClient.setQueryData(
            trpc.trip.getById.queryKey({ id: initialData.id }),
            context.previousTrip,
          );
        }
        toast.error(error.message);
      },
    }),
  );

  // DELETE MUTATION (new)
  const deleteItinerary = useMutation(
    trpc.trip.deleteItinerary.mutationOptions({
      async onMutate(variables) {
        // Cancel in-flight queries
        await queryClient.cancelQueries(
          trpc.trip.getById.queryFilter({ id: initialData.id }),
        );

        // Save snapshot for rollback
        const previousTrip = queryClient.getQueryData(
          trpc.trip.getById.queryKey({ id: initialData.id }),
        );

        // Optimistically remove from cache
        queryClient.setQueryData(
          trpc.trip.getById.queryKey({ id: initialData.id }),
          (oldData) => {
            if (!oldData) return oldData;
            return {
              ...oldData,
              itineraries: {
                ...oldData.itineraries,
                MEETING_POINT: oldData.itineraries.MEETING_POINT.filter(
                  (dest) => dest.id !== variables.id,
                ),
              },
            };
          },
        );

        return { previousTrip };
      },

      onSuccess(result, variables) {
        toast.success("Meeting point deleted", {
          position: "top-center",
        });
      },

      onError(error, variables, context) {
        // Rollback on error
        if (context?.previousTrip) {
          queryClient.setQueryData(
            trpc.trip.getById.queryKey({ id: initialData.id }),
            context.previousTrip,
          );
        }
        toast.error(error.message);
      },
    }),
  );

  const form = useAppForm({
    validators: {
      onSubmit: formSchema,
    },
    defaultValues: {
      time: "10:30:00",
      location: {
        city: "",
        address: "",
        longitude: 0,
        latitude: 0,
      },
    },
    onSubmit: async ({ value }) => {
      // use starting date:
      // initialData.startingDate
      const [h, m] = value.time.split(":").map(Number);

      const date = initialData.startingDate
        ? new Date(initialData.startingDate)
        : new Date();
      date.setHours(h, m, 0);

      await upsert.mutate({
        tripId: initialData.id,
        name: value.location.city,
        location: value.location,
        time: date,
        type: "MEETING_POINT", //always a meeting point
      });

      // close dialog
      setDialogOpen(false);
    },
  });

  // Subscribe to form state for submit button
  const [canSubmit, isSubmitting] = useStore(form.store, (state) => [
    state.canSubmit,
    state.isSubmitting,
  ]);

  // Get live data from cache (includes optimistic updates)
  const tripData = queryClient.getQueryData(
    trpc.trip.getById.queryKey({ id: initialData.id }),
  );
  // Use cached data if available, fallback to initialData
  const meetingPoints =
    tripData?.itineraries.MEETING_POINT ||
    initialData.itineraries.MEETING_POINT;

  // Handler for deleting a point
  const handleDelete = (id: string) => {
    deleteItinerary.mutate({ id });
  };

  return (
    <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
      <div className="space-y-5">
        <div className="grid gap-1 py-5">
          {meetingPoints.length === 0 && (
            <div className="flex items-center flex-col gap-2 py-8">
              <X className="text-muted-foreground w-5 h-5" />
              <p className="text-muted-foreground text-xs text-center max-w-[200px]">
                You haven't added where to meet your customers for this trip!
              </p>
            </div>
          )}

          {meetingPoints.map((point) => (
            <PointCard
              key={point.id}
              onDelete={handleDelete}
              isDeleting={
                deleteItinerary.isPending &&
                deleteItinerary.variables?.id === point.id
              }
              point={{
                id: point.id,
                excursion: point.tripId,
                location: {
                  ...point.location,
                  latitude: Number(point.location.latitude),
                  longitude: Number(point.location.longitude),
                },
                order: point.order,
                pointType: point.type,
                time: point.time,
              }}
            />
          ))}
        </div>
      </div>

      <div
        className={cn(
          "flex w-full",
          meetingPoints.length === 0 && "justify-center",
        )}
      >
        <DialogTrigger
          render={
            <Button variant="ghost" type="button">
              <PlusIcon className="w-4 h-4 mr-2" />
              Add new meeting point
            </Button>
          }
        ></DialogTrigger>
      </div>

      <DialogPopup>
        <DialogHeader>
          <DialogTitle>Select location</DialogTitle>
          <DialogDescription>
            Search and select the location and time
          </DialogDescription>
        </DialogHeader>

        <DialogPanel scrollFade className="grid gap-4 overflow-y-auto">
          <form
            id="location-form"
            onSubmit={(e) => {
              e.preventDefault();
              e.stopPropagation();
              form.handleSubmit();
            }}
            className="grid gap-5"
          >
            <form.Field name="location">
              {(field) => (
                <LocationPicker
                  onChange={(loc) => {
                    field.handleChange({
                      city: loc.name ?? loc.city ?? "",
                      latitude: loc.coordinates.lat,
                      longitude: loc.coordinates.lng,
                      address: loc.address ?? "",
                    });
                  }}
                />
              )}
            </form.Field>

            <form.Field name="time">
              {(field) => (
                <div className="grid gap-2">
                  <label htmlFor="time-picker" className="text-sm font-medium">
                    Meeting Time
                  </label>
                  <Input
                    type="time"
                    id="time-picker"
                    step="60"
                    defaultValue="10:30:00"
                    className="bg-background appearance-none [&::-webkit-calendar-picker-indicator]:hidden [&::-webkit-calendar-picker-indicator]:appearance-none"
                    value={field.state.value.toString()}
                    onChange={(e) => field.handleChange(e.target.value)}
                  />
                </div>
              )}
            </form.Field>
          </form>
        </DialogPanel>
        <DialogFooter variant="bare">
          <DialogClose
            className="flex-1"
            render={
              <Button
                variant="ghost"
                type="button"
                onClick={() => form.reset()}
              >
                Cancel
              </Button>
            }
          ></DialogClose>

          <Button
            form="location-form"
            className="flex-1"
            disabled={!canSubmit || upsert.isPending}
            type="submit"
          >
            {upsert.isPending ? (
              <Spinner className="w-4 h-4" />
            ) : (
              "Add this location"
            )}
          </Button>
        </DialogFooter>
      </DialogPopup>

      <StepperAction pending={upsert.isPending} changed={false} isNew={false} />
    </Dialog>
  );
}
