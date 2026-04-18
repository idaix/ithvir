import { useEffect } from "react";
import { trpc, queryClient } from "@/utils/trpc";
import { useMutation } from "@tanstack/react-query";
import { toast } from "sonner";
import z from "zod";
import type { ITripForm } from "../type";
import StepperAction from "./stepper-action";
import { useAppForm } from "./use-trip-form";
import { useStore } from "@tanstack/react-form";
import { useStepper } from "./stepper";

export function PlacesAndDurationForm({ initialData }: ITripForm) {
  if (!initialData) return null;

  const stepper = useStepper();

  const update = useMutation(
    trpc.trip.update.mutationOptions({
      onSuccess: async (_, variables) => {
        toast.success("Trip updated");
        await queryClient.invalidateQueries(
          trpc.trip.getByTripId.queryFilter({ id: variables.id }),
        );
        stepper.next();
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
      await update.mutateAsync({
        id: initialData.id,
        places: value.places,
        startingDate: value.dateRange.from,
        endingDate: value.dateRange.to,
      });
    },
  });

  // Reset form when server data changes (after save + cache invalidation).
  // This clears dirty state so isDefaultValue becomes true → "Continue" shows instead of "Save".
  useEffect(() => {
    form.reset({
      places: initialData.places ?? 20,
      dateRange: {
        from: initialData.startingDate
          ? new Date(initialData.startingDate)
          : undefined,
        to: initialData.endingDate
          ? new Date(initialData.endingDate)
          : undefined,
      },
    });
  }, [initialData.places, initialData.startingDate, initialData.endingDate]);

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
