import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import { trpc } from "@/utils/trpc";
import { useStepper } from "./stepper";

import { useForm } from "@tanstack/react-form";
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
import type { DateRange } from "react-day-picker";

export function PlacesAndDurationForm({ initialData }: ITripForm) {
  const [isChanged, setIsChanged] = useState(false);
  const [open, setOpen] = useState(false);

  const stepper = useStepper();
  const navigate = useNavigate({
    from: "/dashboard/trips/create/$tripId",
  });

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

  const form = useForm({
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
      <form.Field name="places">
        {(field) => (
          <div className="space-y-1">
            <Label>Title</Label>
            <Input
              value={field.state.value}
              disabled={isPending}
              type="number"
              onChange={(e) => field.handleChange(Number(e.target.value))}
            />
            {field.state.meta.errors.map((e) => (
              <p key={e?.message} className="text-sm text-red-500">
                {e?.message}
              </p>
            ))}
          </div>
        )}
      </form.Field>
      <form.Field name="dateRange">
        {(field) => (
          <div className="space-y-1">
            <Label>Title</Label>
            <Popover open={open} onOpenChange={setOpen}>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  id="date"
                  className="w-48 justify-between font-normal"
                >
                  {field.state.value.from && field.state.value.to
                    ? `${field.state.value.from.toLocaleDateString()} - ${field.state.value.to.toLocaleDateString()}`
                    : "Select date"}
                  <ChevronDownIcon />
                </Button>
              </PopoverTrigger>
              <PopoverContent
                className="w-auto overflow-hidden p-0"
                align="start"
              >
                <Calendar
                  mode="range"
                  defaultMonth={field.state.value.from}
                  selected={field.state.value}
                  onSelect={(e) => {
                    if (e?.from && e?.to) {
                      field.handleChange({ from: e.from, to: e.to });
                    }
                  }}
                />
              </PopoverContent>
            </Popover>
            {field.state.meta.errors.map((e) => (
              <p key={e?.message} className="text-sm text-red-500">
                {e?.message}
              </p>
            ))}
          </div>
        )}
      </form.Field>
      <StepperAction
        pending={isPending}
        changed={isChanged}
        isNew={!initialData?.id}
      />
    </form>
  );
}
