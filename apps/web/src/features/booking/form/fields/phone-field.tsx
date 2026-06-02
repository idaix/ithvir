import { useFieldContext } from "../use-booking-form-hook";
import { PhoneInput } from "@/components/ui/phone-input";
import { Label } from "@/components/ui/label";
import { FieldError } from "@/components/ui/field";

type PhoneFieldProps = {
  label: string;
};

export function PhoneField({ label }: PhoneFieldProps) {
  const field = useFieldContext<string>();
  const isInvalid = field.state.meta.isTouched && !field.state.meta.isValid;

  return (
    <div className="space-y-1.5">
      <Label htmlFor={field.name}>{label}</Label>
      <PhoneInput
        defaultCountry="DZ"
        placeholder="0555 55 55 55"
        value={field.state.value}
        onChange={(value) => field.handleChange(value)}
        onBlur={field.handleBlur}
        aria-invalid={isInvalid}
        variant="lg"
      />
      {isInvalid && <FieldError errors={field.state.meta.errors} />}
    </div>
  );
}
