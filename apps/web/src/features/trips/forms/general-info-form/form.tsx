import { useEffect } from "react";
import StepperAction from "../stepper-action";
import { useStore } from "@tanstack/react-form";
import type { ITripForm } from "../../type";
import { useForm } from "./hooks/use-form";
import { useFormMutation } from "./hooks/use-mutation";
import { useStepper } from "../stepper";

export function TitleForm({ initialData }: ITripForm) {
  if (!initialData) return null;
  const stepper = useStepper();

  const { update, isPending } = useFormMutation(initialData.id, {
    onSuccess: () => stepper.next(),
  });

  const { form } = useForm({
    tripId: initialData.id,
    title: initialData?.title,
    description: initialData?.description,
    numberOfDays: initialData?.numberOfDays,
    update,
    onSuccess: () => stepper.next(),
  });

  // When initialData.title changes (after a successful save + cache invalidation),
  // reset the form to the new server values. This clears the dirty state so
  // isDefaultValue becomes true → StepperAction shows "Continue" instead of "Save".
  useEffect(() => {
    form.reset({
      title: initialData?.title ?? "",
      description: initialData?.description ?? "",
      isMultiDay: (initialData?.numberOfDays ?? 1) > 1,
      numberOfDays: initialData?.numberOfDays ?? 1,
    });
  }, [
    initialData?.title,
    initialData?.description,
    initialData?.numberOfDays,
    initialData?.id,
  ]);

  const [isDefaultValue, isMultiDay] = useStore(form.store, (state) => [
    state.isDefaultValue,
    state.values.isMultiDay,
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
              description="Choose the best, attractive titles"
            />
          </>
        )}
      />
      <form.AppField
        name="description"
        children={(field) => (
          <>
            <field.RichTextField
              label="Description"
              placeholder="Add a description"
              description="Add a description"
            />
          </>
        )}
      />

      <form.AppField
        name="isMultiDay"
        children={(field) => (
          <field.CheckboxField
            label="Multi-day trip"
            description="Check this if the trip lasts more than one day"
          />
        )}
      />

      {isMultiDay && (
        <form.AppField
          name="numberOfDays"
          children={(field) => (
            <field.NumberField
              label="Number of days"
              description="How many days does this trip last?"
            />
          )}
        />
      )}

      <StepperAction
        pending={isPending}
        changed={!isDefaultValue}
        isNew={!initialData?.id}
      />
    </form>
  );
}
