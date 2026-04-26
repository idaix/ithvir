import z from "zod";
import { useAppForm } from "../../use-trip-form";
import { useStore } from "@tanstack/react-form";

const formSchema = z.object({
  title: z.string().min(1, "Title is required"),
  description: z.string().optional(),
});

interface UseFormArgs {
  tripId: string;
  dayNumber: number;
  onSubmit: (args: { tripId: string; dayNumber: number; title: string; description?: string }) => Promise<any>;
  onSuccess: () => void;
  defaultValues?: { title: string; description?: string };
}

export function useForm({ tripId, dayNumber, onSubmit, onSuccess, defaultValues }: UseFormArgs) {
  const form = useAppForm({
    validators: {
      onSubmit: formSchema,
    },
    defaultValues: defaultValues || {
      title: "",
      description: "" as string | undefined,
    },
    onSubmit: async ({ value }) => {
      await onSubmit({
        tripId,
        dayNumber,
        title: value.title,
        description: value.description,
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
