import { useState } from "react";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@/components/ui/field";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { useFieldContext } from "../use-trip-form";
import { Button } from "@/components/ui/button";
import { ChevronDownIcon } from "lucide-react";
import { Calendar } from "@/components/ui/calendar";

type DateFieldProps = {
  label?: string;
  description?: string;
  disabled?: React.ComponentProps<typeof Calendar>["disabled"];
};

export const DateField = ({ label, description, disabled }: DateFieldProps) => {
  const field = useFieldContext<Date>();
  const [open, setOpen] = useState(false);

  const isInvalid = field.state.meta.isTouched && !field.state.meta.isValid;

  return (
    <Field data-invalid={isInvalid} className="flex flex-col gap-2">
      {label && <FieldLabel htmlFor={field.name}>{label}</FieldLabel>}

      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger
          render={
            <Button
              variant="outline"
              id={field.name}
              className="w-full justify-between font-normal"
              aria-invalid={isInvalid}
            >
              {field.state.value
                ? field.state.value.toLocaleDateString()
                : "Select date"}
              <ChevronDownIcon className="h-4 w-4 opacity-50" />
            </Button>
          }
        ></PopoverTrigger>

        <PopoverContent className="w-auto p-0" align="start">
          <Calendar
            mode="single"
            disabled={disabled}
            selected={field.state.value}
            onDayBlur={field.handleBlur}
            onSelect={(date) => {
              if (date) {
                field.handleChange(date);
                setOpen(false);
              }
            }}
          />
        </PopoverContent>
      </Popover>

      {description && <FieldDescription>{description}</FieldDescription>}

      {isInvalid && <FieldError errors={field.state.meta.errors} />}
    </Field>
  );
};
