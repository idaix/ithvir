import { trpc } from "@/utils/trpc";
import { useMutation } from "@tanstack/react-query";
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

export const ItineraryType = {
  MEETING_POINT: "MEETING_POINT",
  DROP_OFF_POINT: "DROP_OFF_POINT",
  DESTINATION: "DESTINATION",
} as const;

const formSchema = z.object({
  id: z.string().optional(),
  location: z.object({
    id: z.string().optional(),
    city: z.string(),
    longitude: z.number(),
    latitude: z.number(),
  }),
});

export function LocationsForm({ initialData }: ITripForm) {
  if (!initialData) return null;

  const upsert = useMutation(
    trpc.trip.upsertItinerary.mutationOptions({
      onSuccess: () => {
        toast.success("Itinerary saved");
      },
      onError: (error) => {
        toast.error(error.message);
      },
    }),
  );

  const form = useAppForm({
    validators: {
      onSubmit: formSchema,
    },
    defaultValues: {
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
        order: 0,
        time: new Date(),
        type: "MEETING_POINT",
      });
    },
  });

  return (
    <Dialog>
      <div className="space-y-5">
        <div className="grid gap-1">
          {initialData?.destinations.length == 0 && (
            <p className="text-xs text-muted-foreground">no points add some!</p>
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

      <div>Hello{JSON.stringify(form.getFieldValue("location"))}</div>

      <DialogTrigger
        className="w-fit"
        render={<Button variant="outline" type="button" />}
      >
        Add new meeting point
      </DialogTrigger>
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
          </DialogPanel>
          <DialogFooter variant="bare">
            <DialogClose render={<Button variant="ghost" type="button" />}>
              Cancel
            </DialogClose>

            {/* Confirm location (Create) - Changed to type="submit" */}
            <Button disabled={upsert.isPending} type="submit">
              {upsert.isPending ? <Spinner /> : "Add this location"}
            </Button>
          </DialogFooter>
        </form>
      </DialogPopup>

      {/* Skip only */}
      <StepperAction pending={upsert.isPending} changed={false} isNew={false} />
    </Dialog>
  );
}
