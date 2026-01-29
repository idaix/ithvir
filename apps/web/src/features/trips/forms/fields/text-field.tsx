import { Input } from "@/components/ui/input-radix";
import { useFieldContext } from "../use-trip-form";
import type { HTMLInputTypeAttribute } from "react";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@/components/ui/field";

type TextFieldProps = {
  label?: string;
  description?: string;
  type?: HTMLInputTypeAttribute;
  placeholder?: string;
};

export const TextField = ({
  label,
  description,
  type = "text",
  placeholder = "",
}: TextFieldProps) => {
  const field = useFieldContext<string>();

  const isInvalid = field.state.meta.isTouched && !field.state.meta.isValid;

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
      <Input
        id={field.name}
        type={type}
        value={field.state.value}
        onChange={(e) => field.handleChange(e.target.value)}
        onBlur={field.handleBlur}
        aria-invalid={isInvalid}
        placeholder={placeholder}
        autoComplete="off"
        className="lg:max-w-[500px]"
      />
      {isInvalid && <FieldError errors={field.state.meta.errors} />}
    </Field>
  );
};
