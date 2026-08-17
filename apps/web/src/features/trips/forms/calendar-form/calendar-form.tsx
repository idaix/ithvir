import { useMutation, useQuery } from "@tanstack/react-query";
import { useStore } from "@tanstack/react-form";
import { startOfDay } from "date-fns";
import type { ITripInitialData } from "../../type";
import { queryClient, trpc } from "@/utils/trpc";
import { toast } from "sonner";
import { useAppForm } from "../use-trip-form";
import z from "zod";
import { CalendarDays, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import StepperAction from "../stepper-action";
import { FormDialog } from "@/components/form-dialog";
import { useState } from "react";
import CalendarItem from "../../components/calendar-item";

export function CalendarForm({ initialData }: ITripInitialData) {
  const [dialogOpen, setDialogOpen] = useState(false);

  const { data: calendars, isLoading } = useQuery(
    trpc.tripCalendar.getByTripId.queryOptions({ tripId: initialData.id }),
  );

  const createMutation = useMutation(
    trpc.tripCalendar.create.mutationOptions({
      onSuccess: async () => {
        toast.success("Calendar entry added");
        await queryClient.invalidateQueries(
          trpc.tripCalendar.getByTripId.queryFilter({ tripId: initialData.id }),
        );
        form.reset();
        setDialogOpen(false);
      },
      onError: (error) => toast.error(error.message),
    }),
  );

  const deleteMutation = useMutation(
    trpc.tripCalendar.delete.mutationOptions({
      onSuccess: async () => {
        toast.success("Calendar entry removed");
        await queryClient.invalidateQueries(
          trpc.tripCalendar.getByTripId.queryFilter({ tripId: initialData.id }),
        );
      },
      onError: (error) => toast.error(error.message),
    }),
  );

  const form = useAppForm({
    defaultValues: {
      startingDate: undefined as Date | undefined,
      endingDate: undefined as Date | undefined,
      places: 20,
    },
    validators: {
      onSubmit: z
        .object({
          startingDate: z.date("Select a starting date"),
          endingDate: z.date("Select an ending date"),
          places: z.number().min(1, "Must offer at least 1 place"),
        })
        .refine(
          (data) =>
            !data.startingDate ||
            !data.endingDate ||
            data.endingDate >= data.startingDate,
          {
            message: "Ending date must be on or after the starting date",
            path: ["endingDate"],
          },
        ),
    },
    onSubmit: async ({ value }) => {
      await createMutation.mutateAsync({
        tripId: initialData.id,
        startingDate: value.startingDate,
        endingDate: value.endingDate,
        places: value.places,
      });
    },
  });

  const startingDate = useStore(
    form.store,
    (state) => state.values.startingDate,
  );
  const today = startOfDay(new Date());

  const sortedCalendars = calendars
    ?.slice()
    .sort(
      (a, b) =>
        new Date(a.startingDate).getTime() - new Date(b.startingDate).getTime(),
    );

  const hasEntries = sortedCalendars && sortedCalendars.length > 0;

  return (
    <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
      <div className="space-y-3">
        {isLoading && (
          <div className="rounded-lg border bg-card p-8 text-center">
            <p className="text-sm text-muted-foreground">
              Loading calendar entries…
            </p>
          </div>
        )}

        <div className="flex flex-wrap gap-2">
          {sortedCalendars?.map((cal) => (
            <CalendarItem
              key={cal.id}
              cal={cal}
              deleteMutation={{
                mutate: async ({ id }) =>
                  await deleteMutation.mutateAsync({ id }),
                isPending: deleteMutation.isPending,
              }}
            />
          ))}
        </div>

        {!isLoading && !hasEntries && (
          <div className="bg-card p-8 text-center">
            <CalendarDays className="mx-auto h-8 w-8 text-muted-foreground/50 mb-3" />
            <p className="text-sm font-medium text-muted-foreground">
              No calendar entries yet
            </p>
            <p className="text-xs text-muted-foreground mt-1">
              Add your first available dates to get started
            </p>
          </div>
        )}

        <div className="w-full flex items-center justify-center mb-5">
          <Button
            type="button"
            variant="outline"
            onClick={() => setDialogOpen(true)}
          >
            <Plus className="mr-2 h-4 w-4" />
            {hasEntries ? "Add New Planning" : "Add your first Planning"}
          </Button>
        </div>
      </div>

      <FormDialog
        title="Add Trip Availability"
        description="Set the available dates and number of places for this trip."
        formId="calendar-form"
        isPending={createMutation.isPending}
        canSubmit={form.state.canSubmit}
        submitLabel="Confirm"
        onCancel={() => form.reset()}
      >
        <form
          id="calendar-form"
          onSubmit={(e) => {
            e.preventDefault();
            e.stopPropagation();
            form.handleSubmit();
          }}
          className="space-y-5"
        >
          <form.AppField
            name="startingDate"
            children={(field) => (
              <field.DateField
                label="What’s the starting date of your activity?"
                disabled={{ before: today }}
              />
            )}
          />
          <form.AppField
            name="endingDate"
            children={(field) => (
              <field.DateField
                label="What’s the ending date of your activity?"
                disabled={[
                  { before: today },
                  ...(startingDate
                    ? [{ before: startOfDay(startingDate) }]
                    : []),
                ]}
              />
            )}
          />

          <form.AppField
            name="places"
            children={(field) => (
              <field.NumberField
                style="normal"
                label="Maximum group size"
                type="number"
                description="What's the maximum total of people in your activity for each time slot? This includes those who don't book on Ithvir."
              />
            )}
          />
        </form>
      </FormDialog>

      <StepperAction
        pending={createMutation.isPending}
        changed={false}
        isNew={false}
      />
    </Dialog>
  );
}
