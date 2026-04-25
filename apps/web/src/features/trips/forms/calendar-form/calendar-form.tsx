import { useMutation, useQuery } from "@tanstack/react-query";
import type { ITripForm } from "../../type";
import { queryClient, trpc } from "@/utils/trpc";
import { toast } from "sonner";
import { useAppForm } from "../use-trip-form";
import z from "zod";
import { CalendarDays, Plus, Trash } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import StepperAction from "../stepper-action";
import { FormDialog } from "@/components/form-dialog";
import { useState } from "react";

export function CalendarForm({ initialData }: ITripForm) {
  if (!initialData) return null;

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
    })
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
    })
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
          }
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

  const sortedCalendars = calendars
    ?.slice()
    .sort(
      (a, b) =>
        new Date(a.startingDate).getTime() - new Date(b.startingDate).getTime()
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

        {sortedCalendars?.map((cal) => (
          <div
            key={cal.id}
            className="group flex flex-col gap-4 rounded-lg border bg-card p-4 shadow-sm transition-colors hover:bg-muted/30 sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="flex items-center gap-4">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-primary/10">
                <CalendarDays className="h-5 w-5 text-primary" />
              </div>
              <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
                <div className="space-y-0.5">
                  <p className="text-xs text-muted-foreground">From</p>
                  <p className="text-sm font-medium">
                    {new Date(cal.startingDate).toLocaleDateString(undefined, {
                      month: "short",
                      day: "numeric",
                      year: "numeric",
                    })}
                  </p>
                </div>
                <div className="space-y-0.5">
                  <p className="text-xs text-muted-foreground">To</p>
                  <p className="text-sm font-medium">
                    {new Date(cal.endingDate).toLocaleDateString(undefined, {
                      month: "short",
                      day: "numeric",
                      year: "numeric",
                    })}
                  </p>
                </div>
                <div className="space-y-0.5">
                  <p className="text-xs text-muted-foreground">Places</p>
                  <p className="text-sm font-medium">{cal.places}</p>
                </div>
              </div>
            </div>

            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="w-full text-muted-foreground hover:text-destructive sm:w-auto sm:opacity-0 sm:group-hover:opacity-100 transition-opacity"
              onClick={() => deleteMutation.mutate({ id: cal.id })}
              disabled={deleteMutation.isPending}
            >
              <Trash className="mr-2 h-4 w-4" />
              Remove
            </Button>
          </div>
        ))}

        {!isLoading && !hasEntries && (
          <div className="rounded-lg border bg-card p-8 text-center">
            <CalendarDays className="mx-auto h-8 w-8 text-muted-foreground/50 mb-3" />
            <p className="text-sm font-medium text-muted-foreground">
              No calendar entries yet
            </p>
            <p className="text-xs text-muted-foreground mt-1">
              Add your first available dates to get started
            </p>
          </div>
        )}

        <Button
          type="button"
          variant="ghost"
          className="w-full border border-dashed hover:border-solid hover:bg-muted/50 transition-all duration-200 py-6"
          onClick={() => setDialogOpen(true)}
        >
          <Plus className="mr-2 h-4 w-4" />
          {hasEntries ? "Add New Calendar" : "Add your first calendar"}
        </Button>
      </div>

      <FormDialog
        title="Add Calendar Entry"
        description="Set the available dates and number of places for this trip."
        formId="calendar-form"
        isPending={createMutation.isPending}
        canSubmit={form.state.canSubmit}
        submitLabel="Add Calendar Entry"
        onCancel={() => form.reset()}
      >
        <form
          id="calendar-form"
          onSubmit={(e) => {
            e.preventDefault();
            e.stopPropagation();
            form.handleSubmit();
          }}
          className="grid gap-5"
        >
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <form.AppField
              name="startingDate"
              children={(field) => (
                <field.DateField
                  label="Starting Date"
                  description="When does this trip start?"
                />
              )}
            />
            <form.AppField
              name="endingDate"
              children={(field) => (
                <field.DateField
                  label="Ending Date"
                  description="When does this trip end?"
                />
              )}
            />
          </div>

          <form.AppField
            name="places"
            children={(field) => (
              <field.NumberField
                label="Available Places"
                type="number"
                description="How many spots?"
              />
            )}
          />
        </form>
      </FormDialog>

      <StepperAction pending={createMutation.isPending} changed={false} isNew={false} />
    </Dialog>
  );
}