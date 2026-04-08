import { useAppForm } from "../../use-trip-form";
import z from "zod";

const formSchema = z.object({
  title: z.string().min(1, "Trip title is required"),
});

interface UseFormArgs {
  tripId: string | undefined;
  title: string | undefined;
  create: (args: { title: string }) => Promise<unknown>;
  update: (args: { tripId: string; title: string }) => Promise<unknown>;
  onSuccess?: () => void;
}

export function useForm({
  tripId,
  title = "",
  create,
  update,
  onSuccess,
}: UseFormArgs) {
  const form = useAppForm({
    defaultValues: {
      title: title,
    },
    validators: {
      onSubmit: formSchema,
    },
    onSubmit: async ({ value }) => {
      if (!tripId) {
        // CREATE MODE
        await create({ title: value.title });
      } else {
        // EDIT MODE — skip if unchanged (isDefaultValue is true when form matches its defaults)
        if (form.state.isDefaultValue) {
          // skip
          onSuccess?.();
          return;
        }
        await update({ tripId, title: value.title });
        // onSuccess is called by the mutation's onSuccess (after invalidation)
      }
    },
  });

  return { form };
}

