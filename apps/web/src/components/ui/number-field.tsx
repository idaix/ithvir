import * as React from "react";
import { NumberField } from "@base-ui/react/number-field";
import { cn } from "@/lib/utils";

export type NumberInputProps = {
  label?: string;
  description?: string;
  className?: string;
  groupClassName?: string;
  inputClassName?: string;
} & React.ComponentPropsWithoutRef<typeof NumberField.Root>;

export const NumberInput = React.forwardRef<HTMLInputElement, NumberInputProps>(
  function NumberInput(
    {
      label,
      description,
      className,
      groupClassName,
      inputClassName,
      id,
      ...props
    },
    ref
  ) {
    const generatedId = React.useId();
    const inputId = id ?? generatedId;

    return (
      <NumberField.Root
        id={inputId}
        className={cn("flex flex-col gap-1", className)}
        {...props}
      >
        <NumberField.Group className={cn("flex items-center", groupClassName)}>
          <NumberField.Decrement className="cursor-pointer flex size-10 items-center justify-center rounded-l-md border border-input bg-muted text-foreground select-none hover:bg-muted/80">
            <MinusIcon />
          </NumberField.Decrement>

          <NumberField.Input
            ref={ref}
            className={cn(
              "h-10 w-24 border-y border-input text-center text-base tabular-nums outline-none",
              "focus-visible:z-10 focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50",
              inputClassName
            )}
          />

          <NumberField.Increment className="cursor-pointer flex size-10 items-center justify-center rounded-r-md border border-input bg-muted text-foreground select-none hover:bg-muted/80">
            <PlusIcon />
          </NumberField.Increment>
        </NumberField.Group>
      </NumberField.Root>
    );
  }
);

function CursorGrowIcon(props: React.ComponentProps<"svg">) {
  return (
    <svg
      width="26"
      height="14"
      viewBox="0 0 24 14"
      fill="black"
      stroke="white"
      xmlns="http://www.w3.org/2000/svg"
      {...props}
    >
      <path d="M19.5 5.5L6.49737 5.51844V2L1 6.9999L6.5 12L6.49737 8.5L19.5 8.5V12L25 6.9999L19.5 2V5.5Z" />
    </svg>
  );
}

function PlusIcon(props: React.ComponentProps<"svg">) {
  return (
    <svg
      width="10"
      height="10"
      viewBox="0 0 10 10"
      fill="none"
      stroke="currentcolor"
      strokeWidth="1.6"
      xmlns="http://www.w3.org/2000/svg"
      {...props}
    >
      <path d="M0 5H5M10 5H5M5 5V0M5 5V10" />
    </svg>
  );
}

function MinusIcon(props: React.ComponentProps<"svg">) {
  return (
    <svg
      width="10"
      height="10"
      viewBox="0 0 10 10"
      fill="none"
      stroke="currentcolor"
      strokeWidth="1.6"
      xmlns="http://www.w3.org/2000/svg"
      {...props}
    >
      <path d="M0 5H10" />
    </svg>
  );
}
