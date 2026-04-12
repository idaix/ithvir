import { useFieldContext } from "../use-trip-form";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@/components/ui/field";
import { Textarea } from "@/components/ui/textarea";

type RichTextFieldProps = {
  label?: string;
  description?: string;
  placeholder?: string;
};

export const RichTextField = ({
  label,
  description,
  placeholder = "",
}: RichTextFieldProps) => {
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
          <Textarea
            id={field.name}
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
