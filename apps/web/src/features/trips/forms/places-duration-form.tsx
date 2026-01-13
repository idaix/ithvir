import { Label } from "@/components/ui/label";

import { trpc } from "@/utils/trpc";

import { useMutation } from "@tanstack/react-query";
import { toast } from "sonner";
import z from "zod";
import { useNavigate } from "@tanstack/react-router";
import type { ITripForm } from ".";
import StepperAction from "./stepper-action";
import { useState } from "react";
import { ChevronDownIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { useAppForm } from "./use-trip-form";

export function PlacesAndDurationForm({ initialData }: ITripForm) {
  const [isChanged, setIsChanged] = useState(false);
  const [open, setOpen] = useState(false);

  if (!initialData) return null;

  const update = useMutation(
    trpc.trip.update.mutationOptions({
      onSuccess: (_, variables) => {
        toast.success("Trip updated");
      },
      onError: (error) => {
        toast.error(error.message);
      },
    })
  );

  const isPending = update.isPending;

  const form = useAppForm({
    defaultValues: {
      places: initialData.places ?? 0,
      dateRange: {
        from: initialData.startingDate
          ? new Date(initialData.startingDate)
          : undefined,
        to: initialData.endingDate
          ? new Date(initialData.endingDate)
          : undefined,
      },
    },
    validators: {
      onSubmit: z.object({
        places: z.number().min(1, "Select number of places!"),
        dateRange: z.object({
          from: z.date(),
          to: z.date(),
        }),
      }),
    },
    onSubmit: async ({ value }) => {
      update.mutate({
        id: initialData.id,
        places: value.places,
        startingDate: value.dateRange.from,
        endingDate: value.dateRange.to,
      });

      // init
      setIsChanged(false);
    },
  });

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        form.handleSubmit();
      }}
      onChange={() => setIsChanged(true)}
      className="space-y-6"
    >
      <form.AppField
        name="places"
        children={(field) => (
          <field.TextField
            label="Places"
            type="number"
            description="How much places do you offer?"
          />
        )}
      />
      <form.AppField
        name="dateRange"
        children={(field) => (
          <field.DateRangeField
            label="Trip Duration"
            type="number"
            description="Please select the starting, return date!"
          />
        )}
      />
      <StepperAction
        pending={isPending}
        changed={isChanged}
        isNew={!initialData?.id}
      />
    </form>
  );
}
