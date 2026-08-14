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
    toast.warning("Please name your trip first, or click Cancel to go back.");
  };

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
                    // label="Trip Title"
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
            <DialogClose
              render={
                <Button
                  variant="default"
                  size="lg"
                  className="sm:flex-1"
                  type="submit"
                />
              }
            >
              Create ✨
            </DialogClose>
          </DialogFooter>
        </form>
      </DialogPopup>
    </Dialog>
  );
}
