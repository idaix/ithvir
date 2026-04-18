import { useAppForm } from "../../use-trip-form";
import z from "zod";

const formSchema = z.object({
  title: z.string().min(1, "Trip title is required"),
  description: z.string(),
});

interface UseFormArgs {
  tripId: string;
  title: string | undefined;
  description?: string;
  update: (args: {
    tripId: string;
    title: string;
    description: string;
  }) => Promise<unknown>;
  onSuccess?: () => void;
}

export function useForm({
  tripId,
  title = "",
  description = "",
  update,
  onSuccess,
}: UseFormArgs) {
  const form = useAppForm({
    defaultValues: {
      title: title,
      description: description,
    },
    validators: {
      onSubmit: formSchema,
    },
    onSubmit: async ({ value }) => {

      console.log("description", value.description);
      if (form.state.isDefaultValue) {
        // skip
        onSuccess?.();
        return;
      }
      await update({
        tripId,
        title: value.title,
        description: value.description,
      });
    },
  });

  return { form };
}

