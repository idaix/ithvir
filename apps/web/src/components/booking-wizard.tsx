/**
 * BookingWizard.tsx  — redesigned with @coss/ui Drawer
 *
 * Architecture
 * ─────────────
 * The root <Drawer> (opened by the parent) wraps Step 1 (date selection).
 * Step 2 (participants/addons) lives in a nested <Drawer> triggered when the
 * user selects a date.  Step 3 (contact + summary) lives in another nested
 * <Drawer> triggered from Step 2's footer.  Step 4 (success) replaces Step 3's
 * content in place — no extra drawer needed.
 *
 * Each step uses <DrawerPanel scrollable scrollFade> so long lists scroll
 * naturally on both mobile and desktop.
 *
 * No TypeScript errors: all event handlers are typed, no `as` casts on
 * setStep, no implicit `any` through omission.
 */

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
} from "lucide-react";
import { toast } from "sonner";
import { useMutation } from "@tanstack/react-query";
import { motion, AnimatePresence } from "motion/react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input-radix";
import { Separator } from "@/components/ui/separator";
import { trpc } from "@/utils/trpc";
import {
  Drawer,
  DrawerClose,
  DrawerPanel,
  DrawerHeader,
  DrawerTitle,
  DrawerDescription,
  DrawerFooter,
  DrawerTrigger,
  DrawerPopup,
  DrawerMenu,
  DrawerMenuItem,
} from "@/components/ui/drawer";

// ─── Types ────────────────────────────────────────────────────────────────────

type PriceItem = { id: string; name: string; price: unknown };
type AddonItem = { id: string; label: string; price: unknown };
type CalendarItem = {
  id: string;
  startingDate: string;
  endingDate: string;
  availablePlaces: number;
  status: string;
};

type TripData = {
  id: string;
  title: string;
  prices: PriceItem[];
  addons: AddonItem[];
  calendars: CalendarItem[];
  organization: { name: string };
};

type BookingWizardProps = {
  trip: TripData;
  initialCalendarId?: string;
  onSuccess?: () => void;
  onClose?: () => void;
};

// ─── Helpers ──────────────────────────────────────────────────────────────────

function toNum(v: unknown): number {
  return Number(v);
}

function tripDays(start: string, end: string): number {
  return Math.max(
    1,
    Math.round(
      (new Date(end).getTime() - new Date(start).getTime()) /
        (1000 * 60 * 60 * 24),
    ),
  );
}

// ─── Step 1: Date Selection ───────────────────────────────────────────────────

type Step1Props = {
  calendars: CalendarItem[];
  selectedCalendarId: string;
  onSelect: (id: string) => void;
};

function Step1DateSelection({
  calendars,
  selectedCalendarId,
  onSelect,
}: Step1Props) {
  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-xl font-semibold tracking-tight">
          Select Departure Date
        </h3>
        <p className="text-sm text-muted-foreground mt-1">
          Choose from the available scheduled dates below.
        </p>
      </div>

      <div className="space-y-2">
        {calendars.map((cal) => {
          const isSelected = selectedCalendarId === cal.id;
          const isSoldOut = cal.availablePlaces <= 0 || cal.status === "FULL";
          const isCancelled = cal.status === "CANCELLED";
          const isDisabled = isSoldOut || isCancelled;

          return (
            // Each calendar option is itself a DrawerTrigger for the Step 2 nested drawer.
            // We render it as a plain button here; the parent (Step1Drawer) wraps
            // it in a nested <Drawer> for Step 2.
            <motion.button
              key={cal.id}
              disabled={isDisabled}
              onClick={() => !isDisabled && onSelect(cal.id)}
              whileHover={!isDisabled ? { scale: 1.01 } : undefined}
              whileTap={!isDisabled ? { scale: 0.99 } : undefined}
              className={[
                "w-full text-left p-4 rounded-xl border transition-all",
                isSelected
                  ? "border-primary bg-primary/5 text-primary"
                  : "border-border hover:border-primary/40 hover:bg-muted/30",
                isDisabled ? "opacity-40 cursor-not-allowed" : "cursor-pointer",
              ].join(" ")}
            >
              <div className="flex items-center gap-3">
                <CalendarIcon
                  className={`w-5 h-5 shrink-0 ${isSelected ? "text-primary" : "text-muted-foreground"}`}
                />
                <div className="flex-1 min-w-0">
                  <span className="font-medium text-foreground block">
                    {format(new Date(cal.startingDate), "MMM d")} –{" "}
                    {format(new Date(cal.endingDate), "MMM d, yyyy")}
                  </span>
                  <span className="text-xs text-muted-foreground block mt-0.5">
                    {tripDays(cal.startingDate, cal.endingDate)} days
                  </span>
                </div>
                {!isDisabled && (
                  <ChevronRight className="w-4 h-4 text-muted-foreground shrink-0" />
                )}
              </div>

              <div className="flex items-center justify-between mt-3 pt-3 border-t border-border/30">
                <div className="flex items-center gap-1.5">
                  <Users
                    className={`w-3.5 h-3.5 ${isSelected ? "text-primary" : "text-muted-foreground"}`}
                  />
                  <span
                    className={`text-xs font-medium ${isSelected ? "text-primary" : "text-muted-foreground"}`}
                  >
                    {isSoldOut
                      ? "Sold Out"
                      : isCancelled
                        ? "Cancelled"
                        : `${cal.availablePlaces} spots left`}
                  </span>
                </div>
                {!isDisabled && (
                  <span className="text-xs font-semibold text-primary">
                    Select
                  </span>
                )}
              </div>
            </motion.button>
          );
        })}
      </div>
    </div>
  );
}

// ─── Step 2: Participants & Addons ────────────────────────────────────────────

type Step2Props = {
  calendar: CalendarItem;
  prices: PriceItem[];
  addons: AddonItem[];
  participants: Record<string, number>;
  addonQtys: Record<string, number>;
  totalParticipants: number;
  onParticipantChange: (id: string, inc: boolean) => void;
  onAddonChange: (id: string, inc: boolean) => void;
};

function Step2Options({
  calendar,
  prices,
  addons,
  participants,
  addonQtys,
  totalParticipants,
  onParticipantChange,
  onAddonChange,
}: Step2Props) {
  const availableSpots = calendar.availablePlaces;

  return (
    <div className="space-y-8">
      <div>
        <div className="flex items-center gap-2 text-[11px] text-primary font-semibold uppercase tracking-widest mb-1">
          <CalendarIcon className="w-3.5 h-3.5" />
          <span>
            {format(new Date(calendar.startingDate), "MMMM d")} –{" "}
            {format(new Date(calendar.endingDate), "MMM d, yyyy")}
          </span>
        </div>
        <h3 className="text-xl font-semibold tracking-tight">
          Participants &amp; Addons
        </h3>
        <p className="text-sm text-muted-foreground mt-1">
          Select how many spots and optionally configure extras.
        </p>
      </div>

      {/* Pricing Tiers */}
      <div className="space-y-4">
        <h4 className="text-[11px] text-muted-foreground font-semibold uppercase tracking-widest">
          Tickets — {availableSpots} spots available
        </h4>
        <div className="divide-y divide-border/40">
          {prices.map((p) => {
            const qty = participants[p.id] ?? 0;
            return (
              <div
                key={p.id}
                className="flex items-center justify-between py-3.5"
              >
                <div>
                  <span className="font-medium text-foreground block">
                    {p.name}
                  </span>
                  <span className="text-sm text-muted-foreground">
                    €{toNum(p.price)}
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    className="h-8 w-8 flex items-center justify-center rounded-full border border-border hover:bg-muted transition-colors disabled:opacity-30"
                    disabled={qty <= 0}
                    onClick={() => onParticipantChange(p.id, false)}
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <motion.span
                    key={qty}
                    initial={{ scale: 1.3, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    className="font-semibold text-sm w-5 text-center tabular-nums"
                  >
                    {qty}
                  </motion.span>
                  <button
                    type="button"
                    className="h-8 w-8 flex items-center justify-center rounded-full border border-border hover:bg-muted transition-colors disabled:opacity-30"
                    disabled={totalParticipants >= availableSpots}
                    onClick={() => onParticipantChange(p.id, true)}
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Addons */}
      {addons.length > 0 && (
        <div className="space-y-4">
          <h4 className="text-[11px] text-muted-foreground font-semibold uppercase tracking-widest">
            Add-ons
          </h4>
          <div className="divide-y divide-border/40">
            {addons.map((a) => {
              const qty = addonQtys[a.id] ?? 0;
              return (
                <div
                  key={a.id}
                  className="flex items-center justify-between py-3.5"
                >
                  <div>
                    <span className="font-medium text-foreground block">
                      {a.label}
                    </span>
                    <span className="text-sm text-muted-foreground">
                      €{toNum(a.price)}
                    </span>
                  </div>
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      className="h-8 w-8 flex items-center justify-center rounded-full border border-border hover:bg-muted transition-colors disabled:opacity-30"
                      disabled={qty <= 0}
                      onClick={() => onAddonChange(a.id, false)}
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <motion.span
                      key={qty}
                      initial={{ scale: 1.3, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      className="font-semibold text-sm w-5 text-center tabular-nums"
                    >
                      {qty}
                    </motion.span>
                    <button
                      type="button"
                      className="h-8 w-8 flex items-center justify-center rounded-full border border-border hover:bg-muted transition-colors"
                      onClick={() => onAddonChange(a.id, true)}
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Step 3: Contact + Summary ────────────────────────────────────────────────

type Step3Props = {
  trip: TripData;
  calendar: CalendarItem;
  participants: Record<string, number>;
  addonQtys: Record<string, number>;
  totalCost: number;
  fullName: string;
  phone: string;
  email: string;
  setFullName: (v: string) => void;
  setPhone: (v: string) => void;
  setEmail: (v: string) => void;
};

function Step3Contact({
  trip,
  calendar,
  participants,
  addonQtys,
  totalCost,
  fullName,
  phone,
  email,
  setFullName,
  setPhone,
  setEmail,
}: Step3Props) {
  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-xl font-semibold tracking-tight">
          Contact Information
        </h3>
        <p className="text-sm text-muted-foreground mt-1">
          Provide the lead traveler's details to submit the booking.
        </p>
      </div>

      <div className="space-y-4">
        <div className="space-y-2">
          <Label
            htmlFor="fullName"
            className="text-[11px] font-semibold uppercase tracking-widest text-muted-foreground"
          >
            Full Name
          </Label>
          <Input
            id="fullName"
            required
            placeholder="Enter your full name"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            className="h-11"
          />
        </div>

        <div className="space-y-2">
          <Label
            htmlFor="email"
            className="text-[11px] font-semibold uppercase tracking-widest text-muted-foreground"
          >
            Email Address
          </Label>
          <Input
            id="email"
            type="email"
            required
            placeholder="e.g. lead@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="h-11"
          />
        </div>

        <div className="space-y-2">
          <Label
            htmlFor="phone"
            className="text-[11px] font-semibold uppercase tracking-widest text-muted-foreground"
          >
            Phone Number
          </Label>
          <Input
            id="phone"
            type="tel"
            required
            placeholder="e.g. +33 6 12 34 56 78"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            className="h-11"
          />
        </div>
      </div>

      <Separator />

      {/* Booking Summary */}
      <div className="space-y-4">
        <span className="text-[11px] text-muted-foreground font-semibold uppercase tracking-widest block">
          Booking Summary
        </span>

        <div className="rounded-xl border border-border/50 bg-muted/20 divide-y divide-border/30 overflow-hidden">
          {/* Date row */}
          <div className="flex justify-between items-center px-4 py-3 text-sm">
            <span className="text-muted-foreground">Dates</span>
            <span className="font-medium text-foreground text-right">
              {format(new Date(calendar.startingDate), "MMM d")} –{" "}
              {format(new Date(calendar.endingDate), "MMM d, yyyy")}
            </span>
          </div>

          {/* Participant rows */}
          {trip.prices.map((p) => {
            const qty = participants[p.id] ?? 0;
            if (qty <= 0) return null;
            return (
              <div
                key={p.id}
                className="flex justify-between items-center px-4 py-3 text-sm"
              >
                <span className="text-muted-foreground">
                  {p.name}{" "}
                  <span className="text-foreground font-medium">×{qty}</span>
                </span>
                <span className="font-medium tabular-nums">
                  €{toNum(p.price) * qty}
                </span>
              </div>
            );
          })}

          {/* Addon rows */}
          {trip.addons.map((a) => {
            const qty = addonQtys[a.id] ?? 0;
            if (qty <= 0) return null;
            return (
              <div
                key={a.id}
                className="flex justify-between items-center px-4 py-3 text-sm"
              >
                <span className="text-muted-foreground">
                  {a.label}{" "}
                  <span className="text-foreground font-medium">×{qty}</span>
                </span>
                <span className="font-medium tabular-nums">
                  €{toNum(a.price) * qty}
                </span>
              </div>
            );
          })}

          {/* Total row */}
          <div className="flex justify-between items-center px-4 py-3 bg-muted/30">
            <span className="font-semibold text-foreground text-sm">Total</span>
            <motion.span
              key={totalCost}
              initial={{ scale: 1.1 }}
              animate={{ scale: 1 }}
              className="text-lg font-bold text-primary tabular-nums"
            >
              €{totalCost}
            </motion.span>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Step 4: Success ──────────────────────────────────────────────────────────

type Step4Props = {
  trip: TripData;
  calendar: CalendarItem;
  totalCost: number;
  fullName: string;
  email: string;
  onClose?: () => void;
};

function Step4Success({
  trip,
  calendar,
  totalCost,
  fullName,
  email,
  onClose,
}: Step4Props) {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.4, ease: "easeOut" }}
      className="flex flex-col items-center justify-center text-center py-12 space-y-6"
    >
      <motion.div
        initial={{ scale: 0 }}
        animate={{ scale: 1 }}
        transition={{ type: "spring", stiffness: 200, damping: 15, delay: 0.1 }}
      >
        <CheckCircle className="w-16 h-16 text-emerald-500" />
      </motion.div>

      <div className="space-y-2">
        <h3 className="text-2xl font-semibold tracking-tight">
          Booking Request Submitted!
        </h3>
        <p className="text-muted-foreground leading-relaxed max-w-md text-sm">
          Thank you, <strong className="text-foreground">{fullName}</strong>.
          Your request is{" "}
          <strong className="text-primary uppercase font-bold">
            Pending Approval
          </strong>
          . We'll email you at{" "}
          <strong className="text-foreground">{email}</strong> once confirmed.
        </p>
      </div>

      <div className="w-full max-w-sm rounded-xl border border-border/50 bg-muted/20 divide-y divide-border/30 overflow-hidden text-sm text-left">
        <div className="flex justify-between items-center px-4 py-3">
          <span className="text-muted-foreground">Trip</span>
          <span className="font-medium text-right">{trip.title}</span>
        </div>
        <div className="flex justify-between items-center px-4 py-3">
          <span className="text-muted-foreground">Dates</span>
          <span className="font-medium text-right">
            {format(new Date(calendar.startingDate), "MMM d")} –{" "}
            {format(new Date(calendar.endingDate), "MMM d, yyyy")}
          </span>
        </div>
        <div className="flex justify-between items-center px-4 py-3 bg-muted/30">
          <span className="font-semibold text-foreground">Total</span>
          <span className="font-bold text-primary tabular-nums">
            €{totalCost}
          </span>
        </div>
      </div>

      <Button onClick={onClose} className="w-full max-w-sm h-11 rounded-xl">
        Close Window
      </Button>
    </motion.div>
  );
}

// ─── Root BookingWizard ────────────────────────────────────────────────────────
// This component is rendered inside the parent DrawerPanel, so it only manages
// the nested Drawer layers for steps 2 → 3 → 4.
// Step 1 is rendered directly (no extra nested Drawer needed — we're already
// inside the root drawer provided by the parent).

export default function BookingWizard({
  trip,
  initialCalendarId = "",
  onSuccess,
  onClose,
}: BookingWizardProps) {
  // ── State ──────────────────────────────────────────────────────────────────
  const [selectedCalendarId, setSelectedCalendarId] =
    useState<string>(initialCalendarId);

  const [step2Open, setStep2Open] = useState<boolean>(!!initialCalendarId);
  const [step3Open, setStep3Open] = useState<boolean>(false);
  const [showSuccess, setShowSuccess] = useState<boolean>(false);

  const [participants, setParticipants] = useState<Record<string, number>>(
    Object.fromEntries(trip.prices.map((p) => [p.id, 0])),
  );
  const [addonQtys, setAddonQtys] = useState<Record<string, number>>(
    Object.fromEntries(trip.addons.map((a) => [a.id, 0])),
  );
  const [fullName, setFullName] = useState<string>("");
  const [phone, setPhone] = useState<string>("");
  const [email, setEmail] = useState<string>("");

  const createBookingMutation = useMutation(
    trpc.booking.create.mutationOptions(),
  );

  // ── Derived ────────────────────────────────────────────────────────────────
  const selectedCalendar = trip.calendars.find(
    (c) => c.id === selectedCalendarId,
  );

  const availableSpots = selectedCalendar?.availablePlaces ?? 0;

  const totalParticipants = Object.values(participants).reduce(
    (a, b) => a + b,
    0,
  );

  const participantCost = trip.prices.reduce((sum, p) => {
    return sum + toNum(p.price) * (participants[p.id] ?? 0);
  }, 0);

  const addonCost = trip.addons.reduce((sum, a) => {
    return sum + toNum(a.price) * (addonQtys[a.id] ?? 0);
  }, 0);

  const totalCost = participantCost + addonCost;

  // ── Handlers ───────────────────────────────────────────────────────────────
  function handleDateSelect(calId: string) {
    setSelectedCalendarId(calId);
    setStep2Open(true);
  }

  function handleParticipantChange(priceId: string, inc: boolean) {
    const current = participants[priceId] ?? 0;
    if (inc && totalParticipants >= availableSpots) {
      toast.warning(
        `Cannot exceed ${availableSpots} participants (capacity reached).`,
      );
      return;
    }
    setParticipants((prev) => ({
      ...prev,
      [priceId]: inc ? current + 1 : Math.max(0, current - 1),
    }));
  }

  function handleAddonChange(addonId: string, inc: boolean) {
    const current = addonQtys[addonId] ?? 0;
    setAddonQtys((prev) => ({
      ...prev,
      [addonId]: inc ? current + 1 : Math.max(0, current - 1),
    }));
  }

  async function handleSubmit() {
    if (!selectedCalendarId) {
      toast.error("Please select a date first");
      return;
    }
    if (totalParticipants <= 0) {
      toast.error("Please select at least one participant");
      return;
    }
    if (!fullName.trim() || !phone.trim() || !email.trim()) {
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
          .filter(([, qty]) => qty > 0)
          .map(([priceId, quantity]) => ({ priceId, quantity })),
        addons: Object.entries(addonQtys)
          .filter(([, qty]) => qty > 0)
          .map(([addonId, quantity]) => ({ addonId, quantity })),
      });

      setShowSuccess(true);
      setStep3Open(false);
      onSuccess?.();
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "Failed to submit booking";
      toast.error(message);
    }
  }

  // ── Render ─────────────────────────────────────────────────────────────────
  return (
    <div className="px-6 py-6">
      {/* ── Step 1 (rendered directly inside parent DrawerPanel) ────────────── */}
      <Step1DateSelection
        calendars={trip.calendars}
        selectedCalendarId={selectedCalendarId}
        onSelect={handleDateSelect}
      />

      {/* ── Step 2 nested Drawer ─────────────────────────────────────────────── */}
      <Drawer open={step2Open} onOpenChange={setStep2Open} position="bottom">
        <DrawerPopup showBar showCloseButton className="max-h-[92dvh]">
          {/* Progress indicator */}
          <div className="px-6 pt-5 pb-3 shrink-0">
            <div className="flex items-center justify-between text-[11px] text-muted-foreground font-semibold uppercase tracking-widest mb-3">
              <span>Step 2 of 3</span>
              <span>Configure Options</span>
            </div>
            <div className="h-1 w-full bg-muted rounded-full overflow-hidden">
              <motion.div
                className="h-full bg-primary rounded-full"
                initial={false}
                animate={{ width: "66%" }}
                transition={{ duration: 0.4, ease: "easeInOut" }}
              />
            </div>
          </div>

          <DrawerPanel scrollable scrollFade className="px-6 py-4">
            {selectedCalendar && (
              <Step2Options
                calendar={selectedCalendar}
                prices={trip.prices}
                addons={trip.addons}
                participants={participants}
                addonQtys={addonQtys}
                totalParticipants={totalParticipants}
                onParticipantChange={handleParticipantChange}
                onAddonChange={handleAddonChange}
              />
            )}
          </DrawerPanel>

          <DrawerFooter className="px-6 flex-row items-center justify-between gap-4">
            <DrawerClose
              render={
                <Button variant="ghost" className="h-11 rounded-xl">
                  <ChevronLeft className="w-4 h-4 mr-1" />
                  Back
                </Button>
              }
            ></DrawerClose>

            <Button
              className="h-11 rounded-xl flex-1"
              disabled={totalParticipants <= 0}
              onClick={() => {
                if (totalParticipants <= 0) {
                  toast.error("Please select at least one participant");
                  return;
                }
                setStep3Open(true);
              }}
            >
              Continue
              <ChevronRight className="w-4 h-4 ml-1" />
            </Button>
          </DrawerFooter>

          {/* ── Step 3 nested inside Step 2 ───────────────────────────────────── */}
          <Drawer
            open={step3Open}
            onOpenChange={setStep3Open}
            position="bottom"
          >
            <DrawerPopup showBar showCloseButton className="max-h-[92dvh]">
              {/* Progress indicator */}
              <div className="px-6 pt-5 pb-3 shrink-0">
                <div className="flex items-center justify-between text-[11px] text-muted-foreground font-semibold uppercase tracking-widest mb-3">
                  <span>Step 3 of 3</span>
                  <span>Contact Details</span>
                </div>
                <div className="h-1 w-full bg-muted rounded-full overflow-hidden">
                  <motion.div
                    className="h-full bg-primary rounded-full"
                    initial={false}
                    animate={{ width: "100%" }}
                    transition={{ duration: 0.4, ease: "easeInOut" }}
                  />
                </div>
              </div>

              <DrawerPanel scrollable scrollFade className="px-6 py-4">
                <AnimatePresence mode="wait">
                  {showSuccess && selectedCalendar ? (
                    <Step4Success
                      key="success"
                      trip={trip}
                      calendar={selectedCalendar}
                      totalCost={totalCost}
                      fullName={fullName}
                      email={email}
                      onClose={onClose}
                    />
                  ) : (
                    <motion.div
                      key="step3"
                      initial={{ opacity: 0, x: 20 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -20 }}
                      transition={{ duration: 0.25 }}
                    >
                      {selectedCalendar && (
                        <Step3Contact
                          trip={trip}
                          calendar={selectedCalendar}
                          participants={participants}
                          addonQtys={addonQtys}
                          totalCost={totalCost}
                          fullName={fullName}
                          phone={phone}
                          email={email}
                          setFullName={setFullName}
                          setPhone={setPhone}
                          setEmail={setEmail}
                        />
                      )}
                    </motion.div>
                  )}
                </AnimatePresence>
              </DrawerPanel>

              {!showSuccess && (
                <DrawerFooter className="px-6 flex-row items-center justify-between gap-4">
                  <DrawerClose
                    render={
                      <Button variant="ghost" className="h-11 rounded-xl">
                        <ChevronLeft className="w-4 h-4 mr-1" />
                        Back
                      </Button>
                    }
                  ></DrawerClose>

                  <Button
                    className="h-11 rounded-xl flex-1 font-semibold"
                    disabled={createBookingMutation.isPending}
                    onClick={handleSubmit}
                  >
                    {createBookingMutation.isPending ? (
                      <>
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        Submitting…
                      </>
                    ) : (
                      <>
                        Confirm Booking
                        <ArrowRight className="w-4 h-4 ml-2" />
                      </>
                    )}
                  </Button>
                </DrawerFooter>
              )}
            </DrawerPopup>
          </Drawer>
        </DrawerPopup>
      </Drawer>
    </div>
  );
}
