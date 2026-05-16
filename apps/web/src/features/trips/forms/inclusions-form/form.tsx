import { useEffect } from "react";
import StepperAction from "../stepper-action";
import { useStore } from "@tanstack/react-form";
import type { ITripForm } from "../../type";
import { useForm } from "./hooks/use-form";
import { useFormMutation } from "./hooks/use-mutation";
import { useStepper } from "../stepper";

export function InclusionsForm({ initialData }: ITripForm) {
  if (!initialData) return null;
  const stepper = useStepper();

  const { update, isPending } = useFormMutation(initialData.id, {
    onSuccess: () => stepper.next(),
  });

  const { form } = useForm({
    tripId: initialData.id,
    included: initialData?.included,
    excluded: initialData?.excluded,
    update,
    onSuccess: () => stepper.next(),
  });

  useEffect(() => {
    form.reset({
      included: initialData?.included,
      excluded: initialData?.excluded,
    });
  }, [initialData?.included, initialData?.excluded]);

  const [isDefaultValue] = useStore(form.store, (state) => [
    state.isDefaultValue,
  ]);

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        form.handleSubmit();
      }}
      className="space-y-5"
    >
      <form.AppField
        name="included"
        children={(field) => (
          <>
            <field.RichTextField
              label="What's included?"
              description="List everything that's included in the price. Start a new line for each one. Ensure it's consistent with your descriptions and highlights."
            />
          </>
        )}
      />
      <form.AppField
        name="excluded"
        children={(field) => (
          <>
            <field.RichTextField
              label="What's not included? (optional)"
              description="Name any optional fees or charges that customers may encounter during the activity. This allows customers to know what to expect."
            />
          </>
        )}
      />
      <StepperAction
        pending={isPending}
        changed={!isDefaultValue}
        isNew={!initialData?.id}
      />
    </form>
  );
}
