import { Dialog, DialogPopup } from "@/components/ui/dialog";
import { useDialog } from "./use-dialog";
import CreateTripForm from "./create-trip-form";

export default function CreateDialog() {
  const modal = useDialog();

  return (
    <Dialog
      open={modal.isOpen}
      onOpenChange={(open) => {
        if (!open) modal.onClose();
      }}
    >
      <DialogPopup className="sm:max-w-sm">
        <CreateTripForm />
      </DialogPopup>
    </Dialog>
  );
}
