import { useState } from "react";
import { format } from "date-fns";
import {
  Calendar as CalendarIcon,
  Users,
  Plus,
  Minus,
  CheckCircle,
  ChevronRight,
  ChevronLeft,
  ArrowRight,
  Loader2,
  Euro,
} from "lucide-react";
import { toast } from "sonner";
import { useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input-radix";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import { trpc } from "@/utils/trpc";

type TripData = {
  id: string;
  title: string;
  prices: { id: string; name: string; price: any }[];
  addons: { id: string; label: string; price: any }[];
  calendars: { id: string; startingDate: string; endingDate: string; availablePlaces: number; status: string }[];
  organization: { name: string };
};

type BookingWizardProps = {
  trip: TripData;
  initialCalendarId?: string;
  onSuccess?: () => void;
  onClose?: () => void;
};

export default function BookingWizard({
  trip,
  initialCalendarId = "",
  onSuccess,
  onClose,
}: BookingWizardProps) {
  const [step, setStep] = useState<1 | 2 | 3 | 4>(initialCalendarId ? 2 : 1);
  const [selectedCalendarId, setSelectedCalendarId] = useState<string>(initialCalendarId);
  const [participants, setParticipants] = useState<Record<string, number>>(
    Object.fromEntries(trip.prices.map((p) => [p.id, 0]))
  );
  const [addons, setAddons] = useState<Record<string, number>>(
    Object.fromEntries(trip.addons.map((a) => [a.id, 0]))
  );
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");

  const createBookingMutation = useMutation(
    trpc.booking.create.mutationOptions()
  );

  const selectedCalendar = trip.calendars.find((c) => c.id === selectedCalendarId);
  const availableSpots = selectedCalendar?.availablePlaces ?? 0;

  const totalParticipants = Object.values(participants).reduce((a, b) => a + b, 0);

  // Calculations
  const participantCost = trip.prices.reduce((sum, p) => {
    const qty = participants[p.id] ?? 0;
    return sum + Number(p.price) * qty;
  }, 0);

  const addonCost = trip.addons.reduce((sum, a) => {
    const qty = addons[a.id] ?? 0;
    return sum + Number(a.price) * qty;
  }, 0);

  const totalCost = participantCost + addonCost;

  const handleParticipantChange = (priceId: string, increment: boolean) => {
    const currentQty = participants[priceId] ?? 0;
    const newQty = increment ? currentQty + 1 : Math.max(0, currentQty - 1);

    if (increment && totalParticipants >= availableSpots) {
      toast.warning(`Cannot select more than ${availableSpots} participants (capacity reached).`);
      return;
    }

    setParticipants((prev) => ({
      ...prev,
      [priceId]: newQty,
    }));
  };

  const handleAddonChange = (addonId: string, increment: boolean) => {
    const currentQty = addons[addonId] ?? 0;
    const newQty = increment ? currentQty + 1 : Math.max(0, currentQty - 1);

    setAddons((prev) => ({
      ...prev,
      [addonId]: newQty,
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCalendarId) {
      toast.error("Please select a date first");
      setStep(1);
      return;
    }
    if (totalParticipants <= 0) {
      toast.error("Please select at least one participant");
      setStep(2);
      return;
    }
    if (!fullName || !phone || !email) {
      toast.error("Please fill out all contact information");
      return;
    }

    try {
      await createBookingMutation.mutateAsync({
        calendarId: selectedCalendarId,
        fullName,
        phone,
        email,
        participants: Object.entries(participants)
          .filter(([_, qty]) => qty > 0)
          .map(([priceId, qty]) => ({ priceId, quantity: qty })),
        addons: Object.entries(addons)
          .filter(([_, qty]) => qty > 0)
          .map(([addonId, qty]) => ({ addonId, quantity: qty })),
      });

      setStep(4);
      onSuccess?.();
    } catch (err: any) {
      toast.error(err.message || "Failed to submit booking");
    }
  };

  // Render Steps
  return (
    <div className="flex flex-col h-full bg-background text-foreground">
      {/* Progress header */}
      {step < 4 && (
        <div className="px-6 pt-4 pb-2 border-b border-border bg-muted/10">
          <div className="flex items-center justify-between text-xs text-muted-foreground font-semibold uppercase tracking-wider mb-2">
            <span>Step {step} of 3</span>
            <span>
              {step === 1 && "Date Selection"}
              {step === 2 && "Configure Options"}
              {step === 3 && "Contact Details"}
            </span>
          </div>
          <div className="h-1.5 w-full bg-border rounded-full overflow-hidden">
            <div
              className="h-full bg-primary transition-all duration-300 ease-in-out"
              style={{ width: `${(step / 3) * 100}%` }}
            />
          </div>
        </div>
      )}

      {/* Main Panel */}
      <div className="flex-1 overflow-y-auto px-6 py-6">
        {step === 1 && (
          <div className="space-y-6">
            <div>
              <h3 className="text-xl font-bold tracking-tight">Select Departure Date</h3>
              <p className="text-sm text-muted-foreground">Choose from the available scheduled dates below.</p>
            </div>

            <div className="grid gap-3">
              {trip.calendars.map((cal) => {
                const isSelected = selectedCalendarId === cal.id;
                const isSoldOut = cal.availablePlaces <= 0 || cal.status === "FULL";
                const isCancelled = cal.status === "CANCELLED";

                return (
                  <button
                    key={cal.id}
                    disabled={isSoldOut || isCancelled}
                    onClick={() => {
                      setSelectedCalendarId(cal.id);
                      setStep(2);
                    }}
                    className={`w-full text-left p-4 rounded-xl border transition-all flex flex-col justify-between ${
                      isSelected
                        ? "border-primary bg-primary/5 ring-1 ring-primary"
                        : "border-border hover:border-primary/40 hover:bg-muted/10"
                    } ${(isSoldOut || isCancelled) ? "opacity-50 cursor-not-allowed bg-muted/5 border-dashed" : "cursor-pointer"}`}
                  >
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-muted rounded-lg border border-border">
                        <CalendarIcon className="w-5 h-5 text-muted-foreground" />
                      </div>
                      <div>
                        <span className="font-semibold text-foreground block">
                          {format(new Date(cal.startingDate), "MMM d")} - {format(new Date(cal.endingDate), "MMM d, yyyy")}
                        </span>
                        <span className="text-xs text-muted-foreground block">
                          Duration: {Math.max(1, Math.round((new Date(cal.endingDate).getTime() - new Date(cal.startingDate).getTime()) / (1000 * 60 * 60 * 24)))} days
                        </span>
                      </div>
                    </div>
                    <div className="flex items-center justify-between mt-3 pt-3 border-t border-border/40 w-full">
                      <div className="flex items-center gap-1.5">
                        <Users className="w-3.5 h-3.5 text-primary" />
                        <span className="text-sm font-semibold text-primary">
                          {isSoldOut ? "Sold Out" : isCancelled ? "Cancelled" : `${cal.availablePlaces} spots left`}
                        </span>
                      </div>
                      {!isSoldOut && !isCancelled && (
                        <div className="text-xs text-primary font-bold flex items-center gap-0.5">
                          Select <ChevronRight className="w-3.5 h-3.5" />
                        </div>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {step === 2 && selectedCalendar && (
          <div className="space-y-8">
            <div>
              <div className="flex items-center gap-2 text-xs text-primary font-semibold uppercase tracking-wider mb-1">
                <CalendarIcon className="w-3.5 h-3.5" />
                <span>
                  {format(new Date(selectedCalendar.startingDate), "MMMM d")} - {format(new Date(selectedCalendar.endingDate), "d, yyyy")}
                </span>
              </div>
              <h3 className="text-xl font-bold tracking-tight">Participants & Addons</h3>
              <p className="text-sm text-muted-foreground">Select how many spots you want to book and optionally configure extras.</p>
            </div>

            {/* Pricing Tiers */}
            <div className="space-y-4">
              <h4 className="font-semibold text-sm text-muted-foreground uppercase tracking-wider border-b border-border/40 pb-2">
                1. Select Tickets (Available spots: {availableSpots})
              </h4>
              <div className="grid gap-4">
                {trip.prices.map((p) => {
                  const qty = participants[p.id] ?? 0;
                  return (
                    <div key={p.id} className="flex items-center justify-between p-4 rounded-xl border border-border bg-card shadow-xs">
                      <div>
                        <span className="font-semibold text-foreground block">{p.name}</span>
                        <span className="text-sm text-primary font-bold">€{Number(p.price)}</span>
                      </div>
                      <div className="flex items-center gap-3">
                        <Button
                          size="icon"
                          variant="outline"
                          type="button"
                          className="h-8 w-8 rounded-lg cursor-pointer"
                          disabled={qty <= 0}
                          onClick={() => handleParticipantChange(p.id, false)}
                        >
                          <Minus className="w-4 h-4" />
                        </Button>
                        <span className="font-bold text-sm w-4 text-center">{qty}</span>
                        <Button
                          size="icon"
                          variant="outline"
                          type="button"
                          className="h-8 w-8 rounded-lg cursor-pointer"
                          disabled={totalParticipants >= availableSpots}
                          onClick={() => handleParticipantChange(p.id, true)}
                        >
                          <Plus className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Addons */}
            {trip.addons.length > 0 && (
              <div className="space-y-4">
                <h4 className="font-semibold text-sm text-muted-foreground uppercase tracking-wider border-b border-border/40 pb-2">
                  2. Select Add-ons
                </h4>
                <div className="grid gap-4">
                  {trip.addons.map((a) => {
                    const qty = addons[a.id] ?? 0;
                    return (
                      <div key={a.id} className="flex items-center justify-between p-4 rounded-xl border border-border bg-card shadow-xs">
                        <div>
                          <span className="font-semibold text-foreground block">{a.label}</span>
                          <span className="text-sm text-primary font-bold">€{Number(a.price)}</span>
                        </div>
                        <div className="flex items-center gap-3">
                          <Button
                            size="icon"
                            variant="outline"
                            type="button"
                            className="h-8 w-8 rounded-lg cursor-pointer"
                            disabled={qty <= 0}
                            onClick={() => handleAddonChange(a.id, false)}
                          >
                            <Minus className="w-4 h-4" />
                          </Button>
                          <span className="font-bold text-sm w-4 text-center">{qty}</span>
                          <Button
                            size="icon"
                            variant="outline"
                            type="button"
                            className="h-8 w-8 rounded-lg cursor-pointer"
                            onClick={() => handleAddonChange(a.id, true)}
                          >
                            <Plus className="w-4 h-4" />
                          </Button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}

        {step === 3 && (
          <div className="space-y-6">
            <div>
              <h3 className="text-xl font-bold tracking-tight">Contact Information</h3>
              <p className="text-sm text-muted-foreground">Please provide the lead traveler contact info to submit the booking.</p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="fullName" className="text-sm font-semibold">Full Name</Label>
                <Input
                  id="fullName"
                  required
                  placeholder="Enter your full name"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="email" className="text-sm font-semibold">Email Address</Label>
                <Input
                  id="email"
                  type="email"
                  required
                  placeholder="e.g. lead@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="phone" className="text-sm font-semibold">Phone Number</Label>
                <Input
                  id="phone"
                  type="tel"
                  required
                  placeholder="e.g. +33 6 12 34 56 78"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                />
              </div>
            </form>

            <Separator className="my-6" />

            {/* Summary card */}
            <div className="rounded-xl border border-border bg-muted/20 p-5 space-y-4">
              <span className="text-xs text-muted-foreground font-bold uppercase tracking-wider block">Booking Invoice Summary</span>
              
              <div className="space-y-2 text-sm">
                {Object.entries(participants).map(([priceId, qty]) => {
                  if (qty <= 0) return null;
                  const priceObj = trip.prices.find((p) => p.id === priceId);
                  if (!priceObj) return null;
                  return (
                    <div key={priceId} className="flex justify-between text-foreground">
                      <span>{priceObj.name} (x{qty})</span>
                      <span className="font-medium">€{Number(priceObj.price) * qty}</span>
                    </div>
                  );
                })}

                {Object.entries(addons).map(([addonId, qty]) => {
                  if (qty <= 0) return null;
                  const addonObj = trip.addons.find((a) => a.id === addonId);
                  if (!addonObj) return null;
                  return (
                    <div key={addonId} className="flex justify-between text-muted-foreground">
                      <span>{addonObj.label} Addon (x{qty})</span>
                      <span className="font-medium">€{Number(addonObj.price) * qty}</span>
                    </div>
                  );
                })}
              </div>

              <Separator className="border-border/40" />

              <div className="flex justify-between items-center pt-1">
                <span className="font-bold text-foreground">Grand Total Amount</span>
                <span className="text-lg font-extrabold text-primary">€{totalCost}</span>
              </div>
            </div>
          </div>
        )}

        {step === 4 && (
          <div className="flex flex-col items-center justify-center text-center h-full py-12 space-y-6">
            <CheckCircle className="w-16 h-16 text-emerald-500 animate-bounce" />
            <div className="space-y-2">
              <h3 className="text-2xl font-bold tracking-tight">Booking Request Submitted!</h3>
              <p className="text-muted-foreground leading-relaxed max-w-md">
                Thank you for your booking request, <strong className="text-foreground">{fullName}</strong>.
                Your request is currently <strong className="text-primary uppercase font-bold">Pending Approval</strong>.
                We will email you at <strong className="text-foreground">{email}</strong> as soon as the agent confirms your spots.
              </p>
            </div>
            
            <div className="w-full max-w-sm rounded-xl border border-border p-4 bg-muted/10 text-left space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Trip Title:</span>
                <span className="font-semibold text-right">{trip.title}</span>
              </div>
              {selectedCalendar && (
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Dates:</span>
                  <span className="font-semibold text-right">
                    {format(new Date(selectedCalendar.startingDate), "MMM d")} - {format(new Date(selectedCalendar.endingDate), "d, yyyy")}
                  </span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-muted-foreground">Total Paid on Arrival:</span>
                <span className="font-bold text-primary">€{totalCost}</span>
              </div>
            </div>

            <Button onClick={onClose} className="w-full max-w-sm h-11 cursor-pointer">
              Close Window
            </Button>
          </div>
        )}
      </div>

      {/* Footer Nav Controls */}
      {step < 4 && (
        <div className="px-6 py-4 border-t border-border flex items-center justify-between gap-4 bg-muted/5">
          {step > 1 ? (
            <Button
              variant="outline"
              type="button"
              className="flex-1 h-11 rounded-xl cursor-pointer"
              onClick={() => setStep((s) => (s - 1) as any)}
            >
              <ChevronLeft className="w-4 h-4 mr-2" />
              Back
            </Button>
          ) : (
            <div className="flex-1" />
          )}

          {step < 3 ? (
            <Button
              className="flex-1 h-11 rounded-xl cursor-pointer"
              type="button"
              disabled={step === 2 && totalParticipants <= 0}
              onClick={() => setStep((s) => (s + 1) as any)}
            >
              Continue
              <ChevronRight className="w-4 h-4 ml-2" />
            </Button>
          ) : (
            <Button
              className="flex-1 h-11 rounded-xl cursor-pointer bg-primary text-primary-foreground font-bold shadow-lg"
              type="button"
              onClick={handleSubmit}
              disabled={createBookingMutation.isPending}
            >
              {createBookingMutation.isPending ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Submitting...
                </>
              ) : (
                <>
                  Confirm Booking
                  <ArrowRight className="w-4 h-4 ml-2" />
                </>
              )}
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
