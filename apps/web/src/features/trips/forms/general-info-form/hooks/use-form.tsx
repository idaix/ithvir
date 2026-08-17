import { useAppForm } from "../../use-trip-form";
import z from "zod";

const formSchema = z.object({
  title: z.string().min(1, "Trip title is required"),
  description: z.string(),
  isMultiDay: z.boolean(),
  numberOfDays: z.number().min(1),
  included: z.string().max(1000, "Max 1000 characters").nullable(),
  excluded: z.string().max(1000, "Max 1000 characters").nullable(),
});

interface UseFormArgs {
  tripId: string;
  title: string | undefined;
  description?: string;
  numberOfDays?: number;
  included: string | null;
  excluded: string | null;
  update: (args: {
    tripId: string;
    title: string;
    description: string;
    numberOfDays?: number;
    included: string | null;
    excluded: string | null;
  }) => Promise<unknown>;
  onSuccess?: () => void;
}

export function useForm({
  tripId,
  title = "",
  description = "",
  numberOfDays = 1,
  included = "",
  excluded = "",
  update,
  onSuccess,
}: UseFormArgs) {
  const form = useAppForm({
    defaultValues: {
      title: title,
      description: description,
      isMultiDay: numberOfDays > 1,
      numberOfDays: numberOfDays,
      included,
      excluded,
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
        numberOfDays: value.isMultiDay ? value.numberOfDays : 1,
        included: value.included,
        excluded: value.excluded,
      });
    },
  });

  return { form };
}
