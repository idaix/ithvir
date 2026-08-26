import { createFormHook, createFormHookContexts } from "@tanstack/react-form";
import { CheckboxField } from "./fields/checkbox-field";
import { DateField } from "./fields/date-field";
import { DateRangeField } from "./fields/date-range-field";
import { NumberField } from "./fields/number-field";
import { RichTextField } from "./fields/rich-text-field";
import { TextField } from "./fields/text-field";
import { TimeField } from "./fields/time-field";

export const { fieldContext, useFieldContext, formContext, useFormContext } =
	createFormHookContexts();

export const { useAppForm } = createFormHook({
	fieldComponents: {
		TextField,
		NumberField,
		DateRangeField,
		RichTextField,
		DateField,
		CheckboxField,
		TimeField,
	},

	formComponents: {},
	fieldContext,
	formContext,
});
