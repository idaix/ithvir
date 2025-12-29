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

export function TitleForm({ initialData }: ITripForm) {
  const stepper = useStepper();
  const navigate = useNavigate({
    from: "/dashboard/trips/create/$tripId",
  });

  // if initialData => update
  // else => create
  const createMutation = useMutation(
    trpc.trip.createByTitle.mutationOptions({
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

  const updateMutation = useMutation(
    trpc.trip.update.mutationOptions({
      onSuccess: (_, variables) => {
        form.setFieldValue("name", variables.title ?? "D@;");
        toast.success("Trip updated" + variables.title);
        stepper.next();
      },
      onError: (error) => {
        toast.error(error.message);
      },
    })
  );

  const isPending = createMutation.isPending || updateMutation.isPending;

  const form = useForm({
    defaultValues: {
      name: initialData?.title ?? "",
    },
    validators: {
      onSubmit: z.object({
        name: z.string().min(1, "Trip name is required"),
      }),
    },
    onSubmit: async ({ value }) => {
      // CREATE MODE → always create
      if (!initialData) {
        createMutation.mutate({ title: value.name });
      }

      // EDIT MODE → nothing changed → just go next
      // EDIT MODE → changed → update
      if (initialData) {
        if (value.name === initialData.title) {
          stepper.next();
          return;
        } else {
          updateMutation.mutate({ id: initialData.id, title: value.name });
        }
      }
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
              disabled={isPending}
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
      <StepperAction pending={isPending} />
    </form>
  );
}
