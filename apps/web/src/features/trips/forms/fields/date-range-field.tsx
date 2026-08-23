import { useState, type HTMLInputTypeAttribute } from "react";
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
import type { DateRange } from "react-day-picker";

type TextFieldProps = {
  label?: string;
  description?: string;
  type?: HTMLInputTypeAttribute;
  placeholder?: string;
};

export const DateRangeField = ({ label, description }: TextFieldProps) => {
  const field = useFieldContext<DateRange>();

  const [open, setOpen] = useState(false);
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
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger
          render={
            <Button
              variant="outline"
              id="date"
              className="w-full lg:max-w-[500px] justify-between font-normal"
            >
              {field.state.value.from && field.state.value.to
                ? `${field.state.value.from.toLocaleDateString()} - ${field.state.value.to.toLocaleDateString()}`
                : "Select date"}
              <ChevronDownIcon />
            </Button>
          }
        ></PopoverTrigger>
        <PopoverContent className="w-auto overflow-hidden p-0" align="start">
          <Calendar
            mode="range"
            defaultMonth={field.state.value.from}
            selected={field.state.value}
            onDayBlur={field.handleBlur}
            aria-invalid={isInvalid}
            onSelect={(e) => {
              if (e?.from && e?.to) {
                field.handleChange({ from: e.from, to: e.to });
              }
            }}
          />
        </PopoverContent>
      </Popover>
      {isInvalid && <FieldError errors={field.state.meta.errors} />}
    </Field>
  );
};
