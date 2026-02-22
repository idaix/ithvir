import { queryClient, trpc } from "@/utils/trpc";
import { Dialog } from "@/components/ui/dialog";
import StepperAction from "../stepper-action";
import { LocationPicker } from "@/components/location-picker";
import { Input } from "@/components/ui/input";
import { useState } from "react";
import { useDeleteMeetingPoint } from "./hooks/use-delete-meeting-point";
import { useUpsertMeetingPoint } from "./hooks/use-upsert-meeting-point";
import { useForm } from "./hooks/use-form";
import { MeetingPointList } from "./components/meeting-point-list";
import type { ITripForm } from "../../type";
import { FormDialog } from "@/components/form-dialog";
import { useQuery } from "@tanstack/react-query";

export function LocationsForm({ initialData }: ITripForm) {
  if (!initialData) return null;

  const [dialogOpen, setDialogOpen] = useState(false);
  const { upsertPoint, isPending } = useUpsertMeetingPoint(initialData.id);
  const { deletePoint, isDeletingId } = useDeleteMeetingPoint(initialData.id);
  const { form, canSubmit } = useForm({
    tripId: initialData.id,
    startingDate: initialData.startingDate,
    onSubmit: upsertPoint,
    onSuccess: () => setDialogOpen(false),
  });

  const { data: tripData } = useQuery(
    trpc.trip.getById.queryOptions({ id: initialData.id }, { initialData }),
  );

  const meetingPoints = tripData?.itineraries?.MEETING_POINT ?? [];
  return (
    <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
      <MeetingPointList
        points={meetingPoints}
        deletingId={isDeletingId}
        onDelete={deletePoint}
      />

      <FormDialog
        title="Select location"
        description="Search and select the location and time"
        formId="location-form"
        isPending={isPending}
        canSubmit={canSubmit}
        submitLabel="Add this location"
        onCancel={() => form.reset()}
      >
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
      </FormDialog>

      <StepperAction pending={isPending} changed={false} isNew={false} />
    </Dialog>
  );
}
