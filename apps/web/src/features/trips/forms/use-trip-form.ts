import { createFormHook, createFormHookContexts } from "@tanstack/react-form";
import { TextField } from "./fields/text-field";
import { DateRangeField } from "./fields/date-range-field";

export const { fieldContext, useFieldContext, formContext, useFormContext } =
  createFormHookContexts();

export const { useAppForm } = createFormHook({
  fieldComponents: { TextField, DateRangeField },
  formComponents: {},
  fieldContext,
  formContext,
});
