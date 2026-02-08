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

const formSchema = z.object({
  id: z.string().optional(),
  time: z.date(),
  location: z.object({
    id: z.string().optional(),
    city: z.string(),
    longitude: z.number(),
    latitude: z.number(),
  }),
});

export function LocationsForm({ initialData }: ITripForm) {
  if (!initialData) return null;

  const queryClient = useQueryClient();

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

        // 1.4 optimistically update cashe - append to array
        queryClient.setQueryData(
          trpc.trip.getById.queryKey({ id: initialData.id }),
          (oldData) => {
            if (!oldData) return oldData;
            return {
              ...oldData,
              destinations: [...oldData.destinations, optimisticItinerary],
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
              destinations: oldData.destinations.map((dest) =>
                // Match by tempId and replace with server result
                dest.id === context?.tempId
                  ? { ...result, isOptimistic: false } // Use server data
                  : dest,
              ),
            };
          },
        );

        toast.success("Itinerary saved");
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

  const form = useAppForm({
    validators: {
      onSubmit: formSchema,
    },
    defaultValues: {
      time: new Date(),
      location: {
        city: "",
        longitude: 0,
        latitude: 0,
      },
    },
    onSubmit: async ({ value }) => {
      console.log("** -- Submitting Values:", value);

      await upsert.mutate({
        tripId: initialData.id,
        name: value.location.city,
        location: value.location,
        time: value.time,
        type: "MEETING_POINT", //always a meeting point
      });
    },
  });

  const [isDefaultValue] = useStore(form.store, (state) => [
    state.isDefaultValue,
  ]);

  return (
    <Dialog>
      <div className="space-y-5">
        <div className="grid gap-1 py-5">
          {initialData?.destinations.length == 0 && (
            <div className="flex items-center flex-col">
              <X className="text-muted-foreground w-4 h-4" />
              <p className="text-muted-foreground text-xs">
                You haven't added where to meet your customers for this trip!
              </p>
            </div>
          )}
          {initialData?.destinations.map((point) => (
            <PointCard
              key={point.id}
              point={{
                id: point.id,
                excursion: point.tripId,
                location: point.location,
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
          initialData?.destinations.length == 0 && "justify-center",
        )}
      >
        <DialogTrigger render={<Button variant="ghost" type="button" />}>
          <PlusIcon className="w-4 h-4 me-2" />
          Add new meeting point
        </DialogTrigger>
      </div>
      <DialogPopup>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            e.stopPropagation();
            form.handleSubmit();
          }}
          className="grid gap-5"
        >
          <DialogHeader>
            <DialogTitle>Select location</DialogTitle>
            <DialogDescription>
              Search and select the location
            </DialogDescription>
          </DialogHeader>
          <DialogPanel>
            <LocationPicker
              onChange={(loc) => {
                form.setFieldValue("location", {
                  city: loc.city ?? "",
                  latitude: loc.coordinates.lat,
                  longitude: loc.coordinates.lng,
                });
                console.log("** Location Updates: ", loc);
              }}
            />

            <Input
              type="time"
              id="time-picker-optional"
              step="1"
              defaultValue="10:30:00"
              className="bg-background appearance-none [&::-webkit-calendar-picker-indicator]:hidden [&::-webkit-calendar-picker-indicator]:appearance-none"
            />
          </DialogPanel>
          <DialogFooter variant="bare">
            <DialogClose render={<Button variant="ghost" type="button" />}>
              Cancel
            </DialogClose>

            <DialogClose
              render={<Button disabled={upsert.isPending} type="submit" />}
            >
              {upsert.isPending ? <Spinner /> : "Add this location"}
            </DialogClose>
          </DialogFooter>
        </form>
      </DialogPopup>

      {/* Skip only */}
      <StepperAction pending={upsert.isPending} changed={false} isNew={false} />
    </Dialog>
  );
}
