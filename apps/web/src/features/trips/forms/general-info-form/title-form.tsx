import StepperAction from "../stepper-action";
import { useStore } from "@tanstack/react-form";
import type { ITripForm } from "../../type";
import { useForm } from "./hooks/use-form";
import { useFormMutation } from "./hooks/use-mutation";

export function TitleForm({ initialData }: ITripForm) {
  const { create, update, isPending } = useFormMutation(initialData?.id);

  const { form } = useForm({
    tripId: initialData?.id,
    title: initialData?.title,
    create,
    update,
  });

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
        name="title"
        children={(field) => (
          <>
            <field.TextField
              label="Title"
              placeholder="Tahwissa..."
              type="text"
              description="CHoose the best, atractive titles"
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
