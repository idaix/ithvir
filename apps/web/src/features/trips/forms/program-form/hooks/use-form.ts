import z from "zod";
import { useAppForm } from "../../use-trip-form";
import { useStore } from "@tanstack/react-form";

const formSchema = z.object({
  title: z.string().min(1, "Title is required"),
});

interface UseFormArgs {
  tripId: string;
  dayNumber: number;
  onSubmit: (args: { tripId: string; dayNumber: number; title: string }) => Promise<any>;
  onSuccess: () => void;
  defaultValues?: { title: string };
}

export function useForm({ tripId, dayNumber, onSubmit, onSuccess, defaultValues }: UseFormArgs) {
  const form = useAppForm({
    validators: {
      onSubmit: formSchema,
    },
    defaultValues: defaultValues || {
      title: "",
    },
    onSubmit: async ({ value }) => {
      await onSubmit({
        tripId,
        dayNumber,
        title: value.title,
      });
      onSuccess();
    },
  });

  const [canSubmit, isSubmitting] = useStore(form.store, (state) => [
    state.canSubmit,
    state.isSubmitting,
  ]);

  return { form, canSubmit, isSubmitting };
}
