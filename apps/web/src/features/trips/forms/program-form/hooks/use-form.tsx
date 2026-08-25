import { useAppForm } from "../../use-trip-form";
import z from "zod";

export const programFormSchema = z.object({
  days: z.array(
    z.object({
      dayNumber: z.number().int().positive(),
      title: z.string(),
      programId: z.string().nullable(),
    }),
  ),
});

export type ProgramDayValue = z.infer<typeof programFormSchema>["days"][number];
export type ProgramFormValues = z.infer<typeof programFormSchema>;

interface UseFormArgs {
  days: ProgramFormValues["days"];
  onSubmit: (values: ProgramFormValues) => void | Promise<void>;
}

export function useForm({ days, onSubmit }: UseFormArgs) {
  const form = useAppForm({
    defaultValues: {
      days,
    },
    validators: {
      onSubmit: programFormSchema,
    },
    onSubmit: async ({ value }) => {
      await onSubmit(value);
    },
  });

  return { form };
}
