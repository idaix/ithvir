import { useNavigate } from "@tanstack/react-router";
import { Dialog, DialogPopup } from "@/components/ui/dialog";
import CreateTripForm from "./create-trip-form";
import { useDialog } from "./use-dialog";

export default function CreateDialog() {
	const modal = useDialog();
	const navigate = useNavigate({
		from: "/dashboard/trips/create/$tripId",
	});

	return (
		<Dialog
			open={modal.isOpen}
			onOpenChange={(open) => {
				if (!open) {
					navigate({ to: "/dashboard/trips" });
				}
			}}
		>
			<DialogPopup className="sm:max-w-sm">
				<CreateTripForm />
			</DialogPopup>
		</Dialog>
	);
}
