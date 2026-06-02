import { FieldError } from "@/components/ui/field";
import { useFieldContext } from "../use-booking-form-hook";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { HTMLInputTypeAttribute } from "react";

type TextFieldProps = {
  label: string;
  placeholder?: string;
  type?: HTMLInputTypeAttribute;
};

export function TextField({
  label,
  placeholder = "",
  type = "text",
}: TextFieldProps) {
  const field = useFieldContext<string>();
  const isInvalid = field.state.meta.isTouched && !field.state.meta.isValid;

  return (
    <div className="space-y-1.5">
      <Label htmlFor={field.name}>{label}</Label>
      <Input
        id={field.name}
        type={type}
        value={field.state.value}
        onChange={(e) => field.handleChange(e.target.value)}
        onBlur={field.handleBlur}
        placeholder={placeholder}
        aria-invalid={isInvalid}
        size="lg"
      />
      {isInvalid && <FieldError errors={field.state.meta.errors} />}
    </div>
  );
}
