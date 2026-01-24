import { trpc } from "@/utils/trpc";
import { useStepper } from "./stepper";

import { useMutation } from "@tanstack/react-query";
import { toast } from "sonner";
import z from "zod";
import { useNavigate } from "@tanstack/react-router";
import StepperAction from "./stepper-action";
import { useAppForm } from "./use-trip-form";
import { useStore } from "@tanstack/react-form";
import type { ITripForm } from "../type";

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
        toast.success("Trip created");
        navigate({
          to: "/dashboard/trips/create/$tripId",
          params: { tripId: res?.id },
        });
      },
      onError: (error) => {
        toast.error(error.message);
      },
    }),
  );

  const updateMutation = useMutation(
    trpc.trip.update.mutationOptions({
      onSuccess: (_, variables) => {
        toast.success("Trip updated - " + variables.title);
      },
      onError: (error) => {
        toast.error(error.message);
      },
    }),
  );

  const isPending = createMutation.isPending || updateMutation.isPending;

  const form = useAppForm({
    defaultValues: {
      title: initialData?.title ?? "",
    },
    validators: {
      onSubmit: z.object({
        title: z.string().min(1, "Trip title is required"),
      }),
    },
    onSubmit: async ({ value }) => {
      // CREATE MODE → always create
      if (!initialData) {
        createMutation.mutate({ title: value.title });
      }

      // EDIT MODE → nothing changed → just go next
      // EDIT MODE → changed → update
      if (initialData) {
        if (value.title === initialData.title) {
          stepper.next();
          return;
        } else {
          updateMutation.mutate({ id: initialData.id, title: value.title });
        }
      }

      // init
      // setIsChanged(false);
    },
  });

  const [isDefaultValue] = useStore(form.store, (state) => [
    state.isDefaultValue,
  ]);

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        form.handleSubmit();
      }}
      className="space-y-5"
    >
      <form.AppField
        name="title"
        children={(field) => (
          <>
            <field.TextField
              label="Title"
              placeholder="Tahwissa..."
              type="text"
              description="CHoose the best, atractive titles"
            />
          </>
        )}
      />
      <StepperAction
        pending={isPending}
        changed={!isDefaultValue}
        isNew={!initialData?.id}
      />
    </form>
  );
}
