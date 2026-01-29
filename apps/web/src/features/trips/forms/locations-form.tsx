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

export const ItineraryType = {
  MEETING_POINT: "MEETING_POINT",
  DROP_OFF_POINT: "DROP_OFF_POINT",
  DESTINATION: "DESTINATION",
} as const;

const formSchema = z.object({
  id: z.string().optional(),
  tripId: z.string(),
  type: z.enum(ItineraryType),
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
    onSubmit: async ({ value }) => {},
  });

  const [isDefaultValue] = useStore(form.store, (state) => [
    state.isDefaultValue,
  ]);

  return (
    <Dialog>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          form.handleSubmit();
        }}
        className="grid gap-5"
      >
        <div className="space-y-5">
          <div className="grid gap-1">
            {initialData?.destinations.length == 0 && (
              <p className="text-xs text-muted-foreground">
                no points add some!
              </p>
            )}
            {initialData?.destinations.map((point) => (
              <div key={point.id}>{point.location.city}</div>
            ))}
          </div>
        </div>

        <div>Hello{JSON.stringify(form.getFieldValue("location"))}</div>

        <DialogTrigger className="w-fit" render={<Button variant="outline" />}>
          Add new meeting point
        </DialogTrigger>
        <DialogPopup>
          <DialogHeader>
            <DialogTitle>Select location</DialogTitle>
            <DialogDescription>
              Search and select the location
            </DialogDescription>
          </DialogHeader>
          <DialogPanel>
            <LocationPicker
              onConfirm={(loc) => {
                form.setFieldValue("location", {
                  city: loc.city ?? "",
                  latitude: loc.coordinates.lat,
                  longitude: loc.coordinates.lng,
                });
                console.log("** Updates: ", loc);
              }}
            />
          </DialogPanel>
          <DialogFooter variant="bare">
            <DialogClose render={<Button variant="ghost" />}>
              Cancel
            </DialogClose>
            <Button type="button">Save</Button>
          </DialogFooter>
        </DialogPopup>

        <StepperAction
          pending={upsert.isPending}
          changed={!isDefaultValue}
          isNew={!initialData?.id}
        />
      </form>
    </Dialog>
  );
}
