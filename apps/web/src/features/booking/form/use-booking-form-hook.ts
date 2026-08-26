import { createFormHook, createFormHookContexts } from "@tanstack/react-form";
import { PhoneField } from "./fields/phone-field";
import { TextField } from "./fields/text-field";

export const { fieldContext, useFieldContext, formContext, useFormContext } =
	createFormHookContexts();

export const { useAppForm } = createFormHook({
	fieldComponents: { TextField, PhoneField },
	formComponents: {},
	fieldContext,
	formContext,
});
