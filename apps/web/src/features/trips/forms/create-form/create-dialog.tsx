import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogPanel,
  DialogPopup,
  DialogTitle,
} from "@/components/ui/dialog";
import { useDialog } from "./use-dialog";
import { useMutation } from "@tanstack/react-query";
import { trpc } from "@/utils/trpc";
import { toast } from "sonner";
import { useNavigate } from "@tanstack/react-router";
import { useAppForm } from "../use-trip-form";
import z from "zod";

export default function CreateDialog() {
  const modal = useDialog();
  const onChange = () => {
    if (!modal.isOpen) {
      modal.onClose();
    }
    toast.warning("You have to create a trip or cancel");
  };

  const navigate = useNavigate({
    from: "/dashboard/trips/create/$tripId",
  });

  const createMutation = useMutation(
    trpc.trip.createByTitle.mutationOptions({
      onSuccess: (res) => {
        toast.success("Trip created");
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
        title: z.string().min(1, "Trip title is required"),
      }),
    },
    onSubmit: async ({ value }) => {
      createMutation.mutate({ title: value.title });
    },
  });

  return (
    <Dialog open={modal.isOpen} onOpenChange={onChange}>
      <DialogPopup className="sm:max-w-sm">
        <form
          className="contents"
          onSubmit={(e) => {
            e.preventDefault();
            form.handleSubmit();
          }}
        >
          <DialogHeader>
            <DialogTitle>Create Trip</DialogTitle>
            <DialogDescription>Create trip</DialogDescription>
          </DialogHeader>
          <DialogPanel className="grid gap-4">
            <form.AppField
              name="title"
              children={(field) => (
                <>
                  <field.TextField
                    style="normal"
                    label="Title"
                    placeholder="Tahwissa..."
                    type="text"
                    description="CHoose the best, atractive titles"
                  />
                </>
              )}
            />
          </DialogPanel>
          <DialogFooter variant="bare">
            <DialogClose
              onClick={() => navigate({ to: "/dashboard/trips" })}
              render={<Button variant="ghost" />}
            >
              Cancel
            </DialogClose>
            <Button type="submit">Create</Button>
          </DialogFooter>
        </form>
      </DialogPopup>
    </Dialog>
  );
}
