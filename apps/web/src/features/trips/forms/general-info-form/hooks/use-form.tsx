import { useAppForm } from "../../use-trip-form";
import z from "zod";

const formSchema = z.object({
  title: z.string().min(1, "Trip title is required"),
});

interface UseFormArgs {
  tripId: string | undefined;
  title: string | undefined;
  create: (args: { title: string }) => Promise<unknown>; // ✅
  update: (args: { tripId: string; title: string }) => Promise<unknown>; // ✅
}

export function useForm({ tripId, title = "", create, update }: UseFormArgs) {
  const form = useAppForm({
    defaultValues: {
      title: title,
    },
    validators: {
      onSubmit: formSchema,
    },
    onSubmit: async ({ value }) => {
      // CREATE MODE → always create
      if (!title) {
        await create({ title: value.title });
      }

      // EDIT MODE → nothing changed → just go next
      // EDIT MODE → changed → update
      if (tripId) {
        if (value.title === title) {
          //   stepper.next();
          return;
        } else {
          update({ tripId: tripId, title: value.title });
        }
      }
    },
  });

  return { form };
}
