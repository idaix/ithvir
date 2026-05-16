import { useAppForm } from "../../use-trip-form";
import z from "zod";

const formSchema = z.object({
  included: z.string().max(1000, "Max 1000 characters").nullable(),
  excluded: z.string().max(1000, "Max 1000 characters").nullable(),
});

interface UseFormArgs {
  tripId: string;
  included: string | null;
  excluded: string | null;
  update: (args: {
    tripId: string;
    included: string | null;
    excluded: string | null;
  }) => Promise<unknown>;
  onSuccess?: () => void;
}

export function useForm({
  tripId,
  included = "",
  excluded = "",
  update,
  onSuccess,
}: UseFormArgs) {
  const form = useAppForm({
    defaultValues: {
      included,
      excluded,
    },
    validators: {
      onSubmit: formSchema,
    },
    onSubmit: async ({ value }) => {
      if (form.state.isDefaultValue) {
        // skip
        onSuccess?.();
        return;
      }
      await update({
        tripId,
        included: value.included,
        excluded: value.excluded,
      });
    },
  });

  return { form };
}
