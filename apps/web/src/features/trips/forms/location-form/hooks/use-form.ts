import z from "zod";
import { useAppForm } from "../../use-trip-form";
import { useStore } from "@tanstack/react-form";
import type { UpsertMeetingPointArgs } from "@/features/trips/type";

const formSchema = z.object({
  time: z.string(),
  location: z.object({
    city: z.string(),
    address: z.string(),
    country: z.string(),
    longitude: z.number(),
    latitude: z.number(),
  }),
  description: z.string(),
});

interface UseFormArgs {
  tripId: string;
  onSubmit: (args: UpsertMeetingPointArgs) => Promise<void>;
  onSuccess: () => void;
}

export function useForm({ tripId, onSubmit, onSuccess }: UseFormArgs) {
  // form creation
  const form = useAppForm({
    validators: {
      onSubmit: formSchema,
    },
    defaultValues: {
      time: "08:00",
      location: {
        city: "",
        address: "",
        country: "",
        longitude: 0,
        latitude: 0,
      },
      description: "",
    },
    onSubmit: async ({ value }) => {
      const [h, m] = value.time.split(":").map(Number);

      const date = new Date();
      date.setHours(h, m, 0);

      await onSubmit({
        tripId: tripId,
        name: value.location.city,
        location: value.location,
        time: date,
        description: value.description,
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
