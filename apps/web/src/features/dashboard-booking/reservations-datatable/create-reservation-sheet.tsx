import {
	Sheet,
	SheetDescription,
	SheetHeader,
	SheetOverlay,
	SheetPopup,
	SheetTitle,
} from "@/components/ui/sheet";
import { CreateReservationForm } from "./create-reservation-form";
import { useCreateReservationSheet } from "./use-create-reservation-sheet";

export function CreateReservationSheet() {
	const isOpen = useCreateReservationSheet((s) => s.isOpen);

	return (
		<Sheet open={isOpen}>
			<SheetOverlay />
			<SheetPopup variant="inset">
				<SheetHeader>
					<SheetTitle>Create reservation</SheetTitle>
					<SheetDescription>
						Manually create a booking on behalf of a guest.
					</SheetDescription>
				</SheetHeader>
				<CreateReservationForm />
			</SheetPopup>
		</Sheet>
	);
}

export default CreateReservationSheet;
