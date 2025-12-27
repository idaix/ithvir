import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Loader2Icon } from "lucide-react";

import { trpc } from "@/utils/trpc";
import { useStepper } from "./stepper";

import { useForm } from "@tanstack/react-form";
import { useMutation } from "@tanstack/react-query";
import { toast } from "sonner";
import z from "zod";
import { useNavigate } from "@tanstack/react-router";

export function TitleForm() {
  const stepper = useStepper();
  const navigate = useNavigate({
    from: "/dashboard/trips/create/$tripId",
  });

  const mutation = useMutation(
    trpc.trip.create.mutationOptions({
      onSuccess: (res) => {
        console.log("RESPONSE/", res);
        toast.success("Trip created");
        navigate({
          to: "/dashboard/trips/create/$tripId",
          params: { tripId: res?.id },
        });
        stepper.next();
      },
      onError: (error) => {
        console.log("RESPONSE/", error);
        toast.error(error.message);
      },
    })
  );

  const form = useForm({
    defaultValues: {
      name: "",
    },
    validators: {
      onSubmit: z.object({
        name: z.string().min(1, "Trip name is required"),
      }),
    },
    onSubmit: async ({ value }) => {
      mutation.mutate({ title: value.name });
    },
  });

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        form.handleSubmit();
      }}
      className="space-y-6"
    >
      <form.Field name="name">
        {(field) => (
          <div className="space-y-1">
            <Label>Trip name</Label>
            <Input
              value={field.state.value}
              onChange={(e) => field.handleChange(e.target.value)}
            />
            {field.state.meta.errors.map((e) => (
              <p key={e?.message} className="text-sm text-red-500">
                {e?.message}
              </p>
            ))}
          </div>
        )}
      </form.Field>

      <div className="flex justify-between">
        <Button
          type="button"
          variant="outline"
          onClick={() => stepper.prev()}
          disabled={stepper.isFirst}
        >
          Back
        </Button>

        <Button type="submit" disabled={mutation.isPending}>
          {mutation.isPending ? (
            <Loader2Icon className="animate-spin" />
          ) : (
            "Continue"
          )}
        </Button>
      </div>
    </form>
  );
}
