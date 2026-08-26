import { Separator } from "@/components/ui/separator";
import type { BookingContactForm } from "../hooks/use-booking-form";
import type { CalendarItem, TripData } from "../types";
import { BookingSummary } from "../ui/booking-summary";

// Accepts the live form instance so fields are controlled by TanStack Form
type StepContactProps = {
	form: BookingContactForm;
	trip: TripData;
	calendar: CalendarItem;
	participants: Record<string, number>;
	addonQtys: Record<string, number>;
	totalCost: number;
};

export function StepContact({
	form,
	trip,
	calendar,
	participants,
	addonQtys,
	totalCost,
}: StepContactProps) {
	return (
		<div className="space-y-5">
			<p className="text-muted-foreground text-sm leading-relaxed">
				Provide the lead traveler's details to confirm.
			</p>

			<div className="space-y-4 px-1">
				<form.AppField name="fullName">
					{(field) => (
						<field.TextField label="Full Name" placeholder="Dai Ithvir" />
					)}
				</form.AppField>
				<form.AppField name="email">
					{(field) => (
						<field.TextField
							label="Email Address"
							type="email"
							placeholder="dai@ithvir.com"
						/>
					)}
				</form.AppField>
				<form.AppField name="phone">
					{(field) => <field.PhoneField label="Phone Number" />}
				</form.AppField>
			</div>

			<Separator />

			<div className="space-y-3">
				<span className="block font-semibold text-[10px] text-muted-foreground uppercase tracking-[0.32px]">
					Booking Summary
				</span>
				<BookingSummary
					trip={trip}
					calendar={calendar}
					participants={participants}
					addonQtys={addonQtys}
					totalCost={totalCost}
				/>
			</div>
		</div>
	);
}
