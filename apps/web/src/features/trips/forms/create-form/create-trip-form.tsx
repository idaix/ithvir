import {
  DialogClose,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogPanel,
  DialogTitle,
} from "@/components/ui/dialog";
import { useNavigate } from "@tanstack/react-router";
import { useMutation } from "@tanstack/react-query";
import { trpc } from "@/utils/trpc";
import { toast } from "sonner";
import { useDialog } from "./use-dialog";
import { useAppForm } from "../use-trip-form";
import z from "zod";
import { Button } from "@/components/ui/button";

export function CreateTripForm() {
  const modal = useDialog();

  const navigate = useNavigate({
    from: "/dashboard/trips/create/$tripId",
  });

  const createMutation = useMutation(
    trpc.trip.createByTitle.mutationOptions({
      onSuccess: (res) => {
        toast.success("Trip created! Let's add the details.");
        modal.onClose();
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

  const form = useAppForm({
    defaultValues: {
      title: "",
    },
    validators: {
      onSubmit: z.object({
        title: z.string().min(1, "Please give your trip a catchy name!"),
      }),
    },
    onSubmit: async ({ value }) => {
      createMutation.mutate({ title: value.title });
    },
  });

  return (
    <form
      className="contents"
      onSubmit={(e) => {
        e.preventDefault();
        form.handleSubmit();
      }}
    >
      <DialogHeader>
        <DialogTitle>Name your new trip</DialogTitle>
        <DialogDescription>
          What's the title that customers will see?
        </DialogDescription>
      </DialogHeader>
      <DialogPanel className="grid gap-4">
        <form.AppField
          name="title"
          children={(field) => (
            <>
              <field.TextField
                style="normal"
                placeholder="Cap Carbon, Timgad, Tikjda..."
                type="text"
              />
            </>
          )}
        />
      </DialogPanel>
      <DialogFooter variant="bare">
        <DialogClose
          onClick={() => navigate({ to: "/dashboard/trips" })}
          render={<Button variant="ghost" size="lg" />}
        >
          Cancel
        </DialogClose>
        <Button
          variant="default"
          size="lg"
          className="sm:flex-1"
          type="submit"
        >
          Create ✨
        </Button>
      </DialogFooter>
    </form>
  );
}

export default CreateTripForm;
