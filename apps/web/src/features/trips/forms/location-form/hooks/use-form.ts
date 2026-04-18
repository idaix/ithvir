import z from "zod";
import { useAppForm } from "../../use-trip-form";
import { useStore } from "@tanstack/react-form";
import type { UpsertMeetingPointArgs } from "@/features/trips/type";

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

interface UseFormArgs {
  tripId: string;
  startingDate: string | Date | null;
  onSubmit: (args: UpsertMeetingPointArgs) => Promise<void>;
  onSuccess: () => void;
}

export function useForm({
  tripId,
  startingDate,
  onSubmit,
  onSuccess,
}: UseFormArgs) {
  // form creation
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

      const date = startingDate ? new Date(startingDate) : new Date();
      date.setHours(h, m, 0);

      await onSubmit({
        tripId: tripId,
        name: value.location.city,
        location: value.location,
        time: date,
      });

      onSuccess();
    },
  });

  // Subscribe to form state for submit button
  const [canSubmit, isSubmitting] = useStore(form.store, (state) => [
    state.canSubmit,
    state.isSubmitting,
  ]);

  return { form, canSubmit, isSubmitting };
}
