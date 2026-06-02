import { Separator } from "@/components/ui/separator";
import type { AnyFieldApi } from "@tanstack/react-form";
import type { CalendarItem, TripData } from "../types";
import { BookingSummary } from "../ui/booking-summary";
import type { BookingContactForm } from "../hooks/use-booking-form";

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
      <p className="text-sm text-muted-foreground leading-relaxed">
        Provide the lead traveler's details to confirm.
      </p>

      <div className="space-y-4 px-1">
        <form.AppField
          name="fullName"
          children={(field) => (
            <field.TextField label="Full Name" placeholder="Dai Ithvir" />
          )}
        />
        <form.AppField
          name="email"
          children={(field) => (
            <field.TextField
              label="Email Address"
              type="email"
              placeholder="dai@ithvir.com"
            />
          )}
        />
        <form.AppField
          name="phone"
          children={(field) => <field.PhoneField label="Phone Number" />}
        />
      </div>

      <Separator />

      <div className="space-y-3">
        <span className="text-[10px] text-muted-foreground font-semibold uppercase tracking-[0.32px] block">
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
