import { Input } from "@/components/ui/input-radix";
import { useFieldContext } from "../use-trip-form";
import type { HTMLInputTypeAttribute } from "react";
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@/components/ui/field";

type TextFieldProps = {
  label?: string;
  description?: string;
  type?: HTMLInputTypeAttribute;
  placeholder?: string;
  style?: "flex" | "normal"  
};

export const TextField = ({
  label,
  description,
  type = "text",
  placeholder = "",
  style = "flex",
}: TextFieldProps) => {
  const field = useFieldContext<string>();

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
  } else {
    
    return (
      <Field data-invalid={isInvalid} className="gap-1.5 focus-within:ring-0">
        <div className="flex flex-col gap-1">
          <FieldLabel htmlFor={field.name} className="text-sm font-semibold tracking-tight">
            {label}
          </FieldLabel>
          {description && (
            <FieldDescription className="text-xs text-muted-foreground/80">
              {description}
            </FieldDescription>
          )}
        </div>
        <FieldContent>
          <Input
            id={field.name}
            type={type}
            value={field.state.value}
            onChange={(e) => field.handleChange(e.target.value)}
            onBlur={field.handleBlur}
            aria-invalid={isInvalid}
            placeholder={placeholder}
            autoComplete="off"
            className="w-full transition-all duration-200 focus-visible:ring-offset-1"
          />
          {isInvalid && <FieldError errors={field.state.meta.errors} />}
        </FieldContent>
      </Field>
    );
  }
};
