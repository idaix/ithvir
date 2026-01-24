import { trpc } from "@/utils/trpc";
import { useMutation } from "@tanstack/react-query";
import { toast } from "sonner";
import z from "zod";
import type { ITripForm } from "../type";
import StepperAction from "./stepper-action";
import { useAppForm } from "./use-trip-form";
import { useStore } from "@tanstack/react-form";

export function PlacesAndDurationForm({ initialData }: ITripForm) {
  if (!initialData) return null;

  const update = useMutation(
    trpc.trip.update.mutationOptions({
      onSuccess: (_, variables) => {
        toast.success("Trip updated");
      },
      onError: (error) => {
        toast.error(error.message);
      },
    }),
  );

  const isPending = update.isPending;

  const form = useAppForm({
    defaultValues: {
      places: initialData.places ?? 20,
      dateRange: {
        from: initialData.startingDate
          ? new Date(initialData.startingDate)
          : undefined,
        to: initialData.endingDate
          ? new Date(initialData.endingDate)
          : undefined,
      },
    },
    validators: {
      onSubmit: z.object({
        places: z.number().min(1, "Select number of places!"),
        dateRange: z.object({
          from: z.date(),
          to: z.date(),
        }),
      }),
    },
    onSubmit: async ({ value }) => {
      update.mutate({
        id: initialData.id,
        places: value.places,
        startingDate: value.dateRange.from,
        endingDate: value.dateRange.to,
      });
    },
  });

  const [isDefaultValue] = useStore(form.store, (state) => [
    state.isDefaultValue,
  ]);

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        form.handleSubmit();
      }}
      className="space-y-6"
    >
      <form.AppField
        name="places"
        children={(field) => (
          <field.NumberField
            label="Places"
            type="number"
            description="How much places do you offer?"
          />
        )}
      />
      <form.AppField
        name="dateRange"
        children={(field) => (
          <field.DateRangeField
            label="Trip Duration"
            type="number"
            description="Please select the starting, return date!"
          />
        )}
      />
      <StepperAction
        pending={isPending}
        changed={!isDefaultValue}
        isNew={!initialData?.id}
      />
    </form>
  );
}
