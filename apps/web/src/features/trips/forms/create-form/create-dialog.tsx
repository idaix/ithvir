import { Dialog, DialogPopup } from "@/components/ui/dialog";
import CreateTripForm from "./create-trip-form";
import { useDialog } from "./use-dialog";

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
