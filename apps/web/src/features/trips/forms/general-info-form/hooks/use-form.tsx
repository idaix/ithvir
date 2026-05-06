import { useAppForm } from "../../use-trip-form";
import z from "zod";

const formSchema = z.object({
  title: z.string().min(1, "Trip title is required"),
  description: z.string(),
  isMultiDay: z.boolean(),
  numberOfDays: z.number().min(1),
});

interface UseFormArgs {
  tripId: string;
  title: string | undefined;
  description?: string;
  numberOfDays?: number;
  update: (args: {
    tripId: string;
    title: string;
    description: string;
    numberOfDays?: number;
  }) => Promise<unknown>;
  onSuccess?: () => void;
}

export function useForm({
  tripId,
  title = "",
  description = "",
  numberOfDays = 1,
  update,
  onSuccess,
}: UseFormArgs) {
  const form = useAppForm({
    defaultValues: {
      title: title,
      description: description,
      isMultiDay: numberOfDays > 1,
      numberOfDays: numberOfDays,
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
      });
    },
  });

  return { form };
}

