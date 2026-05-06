import { useFieldContext } from "../use-trip-form";
import type { HTMLInputTypeAttribute } from "react";
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@/components/ui/field";
import { NumberInput } from "@/components/ui/number-field";

type FieldProps = {
  label?: string;
  description?: string;
  type?: HTMLInputTypeAttribute;
  style?: "flex" | "normal";
};

export const NumberField = ({
  label,
  description,
  style = "flex",
}: FieldProps) => {
  const field = useFieldContext<number>();

  const isInvalid = field.state.meta.isTouched && !field.state.meta.isValid;

  if (style === "flex") {
    return (
      <Field
        data-invalid={isInvalid}
        className="lg:flex lg:flex-row lg:items-center lg:space-y-0 gap-5"
      >
        <div className="lg:max-w-[350px]">
          <FieldLabel htmlFor={field.name}>{label}</FieldLabel>
          <FieldDescription className="hidden lg:block">
            {description}
          </FieldDescription>
        </div>

        <NumberInput
          id={field.name}
          value={field.state.value}
          onValueChange={(value) => field.handleChange(Number(value))}
          onBlur={field.handleBlur}
          min={1}
          max={999}
          step={1}
          aria-invalid={isInvalid}
          className="lg:max-w-[500px]"
        />

        {isInvalid && <FieldError errors={field.state.meta.errors} />}
      </Field>
    );
  }

  return (
    <Field data-invalid={isInvalid} className="gap-1.5 focus-within:ring-0">
      <div className="flex flex-col gap-1">
        <FieldLabel
          htmlFor={field.name}
          className="text-sm font-semibold tracking-tight"
        >
          {label}
        </FieldLabel>

        {description && (
          <FieldDescription className="text-xs text-muted-foreground/80">
            {description}
          </FieldDescription>
        )}
      </div>

      <FieldContent>
        <NumberInput
          id={field.name}
          value={field.state.value}
          onValueChange={(value) => field.handleChange(Number(value))}
          onBlur={field.handleBlur}
          min={1}
          max={999}
          step={1}
          aria-invalid={isInvalid}
          className="w-full transition-all duration-200 focus-visible:ring-offset-1"
        />

        {isInvalid && <FieldError errors={field.state.meta.errors} />}
      </FieldContent>
    </Field>
  );
};
