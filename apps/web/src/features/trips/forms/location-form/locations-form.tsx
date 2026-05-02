import { trpc } from "@/utils/trpc";
import { Dialog } from "@/components/ui/dialog";
import StepperAction from "../stepper-action";
import { LocationPicker } from "@/components/location-picker";
import { Input } from "@/components/ui/input";
import { useState } from "react";
import { useDeleteMeetingPoint } from "./hooks/use-delete-meeting-point";
import { useUpsertMeetingPoint } from "./hooks/use-upsert-meeting-point";
import { useForm } from "./hooks/use-form";
import { MeetingPointList } from "./components/meeting-point-list";
import type { ITripForm, PointType } from "../../type";
import { FormDialog } from "@/components/form-dialog";
import { useQuery } from "@tanstack/react-query";

export function LocationsForm({
  initialData,
  type = "MEETING_POINT",
}: ITripForm & { type?: PointType }) {
  if (!initialData) return null;

  const [dialogOpen, setDialogOpen] = useState(false);
  const { upsertPoint, isPending } = useUpsertMeetingPoint(
    initialData.id,
    type,
  );
  const { deletePoint, isDeletingId } = useDeleteMeetingPoint(
    initialData.id,
    type,
  );
  const { form, canSubmit } = useForm({
    tripId: initialData.id,
    onSubmit: upsertPoint,
    onSuccess: () => setDialogOpen(false),
  });

  const { data: tripData } = useQuery(
    trpc.trip.getByTripId.queryOptions({ id: initialData.id }, { initialData }),
  );

  const meetingPoints = tripData?.locations?.[type] ?? [];
  return (
    <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
      <MeetingPointList
        points={meetingPoints}
        deletingId={isDeletingId}
        onDelete={deletePoint}
        emptyMessage={
          type === "MEETING_POINT"
            ? "You haven't added where to meet your customers for this trip!"
            : "You haven't added any destinations for this trip!"
        }
        addButtonLabel={
          type === "MEETING_POINT" ? "New meeting point" : "New location"
        }
      />

      <FormDialog
        title="Add a location"
        description={
          type === "MEETING_POINT"
            ? "Search and select the location and time"
            : "A detailed itinerary helps travelers know what to expect."
        }
        formId="location-form"
        isPending={isPending}
        canSubmit={canSubmit}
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
                    country: loc.country ?? "",
                  });
                }}
              />
            )}
          </form.Field>

          {type === "MEETING_POINT" && (
            <>
              <form.Field name="time">
                {(field) => (
                  <div className="grid gap-2">
                    <label
                      htmlFor="time-picker"
                      className="text-sm font-medium"
                    >
                      {type === "MEETING_POINT"
                        ? "When do customers need to arrive?"
                        : "Time"}
                    </label>
                    <Input
                      type="time"
                      id="time-picker"
                      step="60"
                      defaultValue="08:00:00"
                      className="bg-background appearance-none [&::-webkit-calendar-picker-indicator]:hidden [&::-webkit-calendar-picker-indicator]:appearance-none"
                      value={field.state.value.toString()}
                      onChange={(e) => field.handleChange(e.target.value)}
                    />
                  </div>
                )}
              </form.Field>
              <form.AppField
                name="description"
                children={(field) => (
                  <>
                    <field.RichTextField
                      label={
                        type === "MEETING_POINT"
                          ? "Describe the meeting point (optional)"
                          : "A detailed itinerary helps travelers know what to expect."
                      }
                      description="Is there a specific landmark to look out for? How will customers recognize the guide?"
                      style="normal"
                    />
                  </>
                )}
              />
            </>
          )}
        </form>
      </FormDialog>

      <StepperAction pending={isPending} changed={false} isNew={false} />
    </Dialog>
  );
}
