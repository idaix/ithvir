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
};

export const DateField = ({ label, description }: DateFieldProps) => {
  const field = useFieldContext<Date>();

  const [open, setOpen] = useState(false);
  const isInvalid = field.state.meta.isTouched && !field.state.meta.isValid;

  return (
    <Field data-invalid={isInvalid} className="flex flex-col gap-2">
      {label && <FieldLabel htmlFor={field.name}>{label}</FieldLabel>}
      
      {description && (
        <FieldDescription>{description}</FieldDescription>
      )}

      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            variant="outline"
            id={field.name}
            className="w-full justify-between font-normal"
          >
            {field.state.value
              ? field.state.value.toLocaleDateString()
              : "Select date"}
            <ChevronDownIcon />
          </Button>
        </PopoverTrigger>

        <PopoverContent className="w-auto p-0" align="start">
          <Calendar
            mode="single"
            selected={field.state.value}
            onDayBlur={field.handleBlur}
            aria-invalid={isInvalid}
            onSelect={(date) => {
              if (date) {
                field.handleChange(date);
                setOpen(false);
              }
            }}
          />
        </PopoverContent>
      </Popover>

      {isInvalid && <FieldError errors={field.state.meta.errors} />}
    </Field>
  );
};