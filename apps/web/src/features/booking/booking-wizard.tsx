import { useState, useRef, useLayoutEffect, type ReactNode } from "react";
import { format } from "date-fns";
import {
  Calendar as CalendarIcon,
  Users,
  Plus,
  Minus,
  CheckCircle,
  ChevronLeft,
  ArrowRight,
  Loader2,
} from "lucide-react";
import { toast } from "sonner";
import { useMutation } from "@tanstack/react-query";
import { motion, AnimatePresence, type Variants } from "motion/react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { trpc } from "@/utils/trpc";

// ─── Types ─────────────────────────────────────────────────────────────────────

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

// ─── Helpers ───────────────────────────────────────────────────────────────────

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

// ─── Animation Primitives ──────────────────────────────────────────────────────

const slideVariants: Variants = {
  enter: (dir: number) => ({
    x: dir >= 0 ? "100%" : "-100%",
    opacity: 0,
  }),
  center: { x: "0%", opacity: 1 },
  exit: (dir: number) => ({
    x: dir >= 0 ? "-40%" : "40%",
    opacity: 0,
  }),
};

function SlideStep({
  children,
  direction,
  onHeightReady,
}: {
  children: ReactNode;
  direction: number;
  onHeightReady: (h: number) => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    if (ref.current) onHeightReady(ref.current.offsetHeight);
  }, [children, onHeightReady]);

  return (
    <motion.div
      ref={ref}
      custom={direction}
      variants={slideVariants}
      initial="enter"
      animate="center"
      exit="exit"
      transition={{ duration: 0.35, ease: [0.32, 0.72, 0, 1] }}
      style={{ position: "absolute", left: 0, right: 0, top: 0 }}
    >
      {children}
    </motion.div>
  );
}

// ─── Minimal Step Header ───────────────────────────────────────────────────────

const STEP_TITLES = ["Select Date", "Participants", "Contact"];

function StepHeader({
  currentStep,
  onBack,
}: {
  currentStep: number;
  onBack: () => void;
}) {
  const showBack = currentStep > 1;

  return (
    <div className="flex items-center gap-3 mb-6">
      {showBack && (
        <Button type="button" size="icon" variant="ghost" onClick={onBack}>
          <ChevronLeft className="w-4 h-4 " />
        </Button>
      )}

      <div className="flex-1">
        <span className="text-[10px] font-bold tracking-[0.32px] text-muted-foreground">
          Step {currentStep} of 3
        </span>
        <h2 className="text-lg font-semibold tracking-tight leading-tight">
          {STEP_TITLES[currentStep - 1]}
        </h2>
      </div>
    </div>
  );
}

// ─── Step 1: Date Selection ────────────────────────────────────────────────────

function Step1DateSelection({
  calendars,
  selectedCalendarId,
  onSelect,
}: {
  calendars: CalendarItem[];
  selectedCalendarId: string;
  onSelect: (id: string) => void;
}) {
  return (
    <div className="space-y-3">
      <p className="text-sm text-muted-foreground leading-relaxed">
        Choose from the available scheduled dates below.
      </p>

      <div className="space-y-2">
        {calendars.map((cal) => {
          const isSelected = selectedCalendarId === cal.id;
          const isSoldOut = cal.availablePlaces <= 0 || cal.status === "FULL";
          const isCancelled = cal.status === "CANCELLED";
          const isDisabled = isSoldOut || isCancelled;

          return (
            <motion.button
              key={cal.id}
              disabled={isDisabled}
              onClick={() => !isDisabled && onSelect(cal.id)}
              whileTap={!isDisabled ? { scale: 0.99 } : undefined}
              className={[
                "w-full text-left p-4 rounded-xl border transition-all",
                isSelected
                  ? "border-primary/50 bg-card"
                  : "hover:border-primary/50 hover:bg-card/50",
                isDisabled ? "opacity-40 cursor-not-allowed" : "cursor-pointer",
              ].join(" ")}
            >
              <div className="flex items-center gap-3">
                <CalendarIcon
                  className={`w-4 h-4 shrink-0 ${isSelected ? "" : "text-muted-foreground"}`}
                />
                <div className="flex-1 min-w-0">
                  <span className="font-medium  block text-sm">
                    {format(new Date(cal.startingDate), "MMM d")} –{" "}
                    {format(new Date(cal.endingDate), "MMM d, yyyy")}
                  </span>
                  <span className="text-xs text-muted-foreground block mt-0.5">
                    {tripDays(cal.startingDate, cal.endingDate)} days
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <Users
                    className={`w-3.5 h-3.5 ${isSelected ? "" : "text-muted-foreground"}`}
                  />
                  <span
                    className={`text-xs font-medium ${isSelected ? "" : "text-muted-foreground"}`}
                  >
                    {isSoldOut
                      ? "Sold Out"
                      : isCancelled
                        ? "Cancelled"
                        : `${cal.availablePlaces} left`}
                  </span>
                </div>
              </div>
            </motion.button>
          );
        })}
      </div>
    </div>
  );
}

// ─── Step 2: Participants & Addons ─────────────────────────────────────────────

function Step2Options({
  calendar,
  prices,
  addons,
  participants,
  addonQtys,
  totalParticipants,
  onParticipantChange,
  onAddonChange,
}: {
  calendar: CalendarItem;
  prices: PriceItem[];
  addons: AddonItem[];
  participants: Record<string, number>;
  addonQtys: Record<string, number>;
  totalParticipants: number;
  onParticipantChange: (id: string, inc: boolean) => void;
  onAddonChange: (id: string, inc: boolean) => void;
}) {
  const availableSpots = calendar.availablePlaces;

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-1.5 text-[10px] text-primary font-semibold uppercase tracking-[0.32px] mb-1">
        <CalendarIcon className="w-3 h-3" />
        <span>
          {format(new Date(calendar.startingDate), "MMMM d")} –{" "}
          {format(new Date(calendar.endingDate), "MMM d, yyyy")}
        </span>
      </div>

      {/* Pricing Tiers */}
      <div className="space-y-3">
        <span className="text-[10px] text-muted-foreground font-semibold uppercase tracking-[0.32px] block">
          Tickets — {availableSpots} spots available
        </span>
        <div className="divide-y divide-[#ebebeb]">
          {prices.map((p) => {
            const qty = participants[p.id] ?? 0;
            return (
              <div
                key={p.id}
                className="flex items-center justify-between py-3"
              >
                <div>
                  <span className="font-medium  block text-sm">{p.name}</span>
                  <span className="text-xs text-muted-foreground">
                    €{toNum(p.price)}
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    className="h-8 w-8 flex items-center justify-center rounded-full border hover:bg-[#f7f7f7] transition-colors disabled:opacity-30"
                    disabled={qty <= 0}
                    onClick={() => onParticipantChange(p.id, false)}
                  >
                    <Minus className="w-3 h-3" />
                  </button>
                  <motion.span
                    key={qty}
                    initial={{ scale: 1.4, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    className="font-semibold text-sm w-5 text-center tabular-nums "
                  >
                    {qty}
                  </motion.span>
                  <button
                    type="button"
                    className="h-8 w-8 flex items-center justify-center rounded-full border hover:bg-[#f7f7f7] transition-colors disabled:opacity-30"
                    disabled={totalParticipants >= availableSpots}
                    onClick={() => onParticipantChange(p.id, true)}
                  >
                    <Plus className="w-3 h-3" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Addons */}
      {addons.length > 0 && (
        <div className="space-y-3">
          <span className="text-[10px] text-muted-foreground font-semibold uppercase tracking-[0.32px] block">
            Add-ons
          </span>
          <div className="divide-y">
            {addons.map((a) => {
              const qty = addonQtys[a.id] ?? 0;
              return (
                <div
                  key={a.id}
                  className="flex items-center justify-between py-3"
                >
                  <div>
                    <span className="font-medium  block text-sm">
                      {a.label}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      €{toNum(a.price)}
                    </span>
                  </div>
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      className="h-8 w-8 flex items-center justify-center rounded-full border hover:bg-[#f7f7f7] transition-colors disabled:opacity-30"
                      disabled={qty <= 0}
                      onClick={() => onAddonChange(a.id, false)}
                    >
                      <Minus className="w-3 h-3" />
                    </button>
                    <motion.span
                      key={qty}
                      initial={{ scale: 1.4, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      className="font-semibold text-sm w-5 text-center tabular-nums "
                    >
                      {qty}
                    </motion.span>
                    <button
                      type="button"
                      className="h-8 w-8 flex items-center justify-center rounded-full border hover:bg-[#f7f7f7] transition-colors"
                      onClick={() => onAddonChange(a.id, true)}
                    >
                      <Plus className="w-3 h-3" />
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

// ─── Step 3: Contact + Summary ─────────────────────────────────────────────────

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
}: {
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
}) {
  return (
    <div className="space-y-5">
      <p className="text-sm text-muted-foreground leading-relaxed">
        Provide the lead traveler's details to confirm.
      </p>

      <div className="space-y-4 px-1">
        <div className="space-y-1.5">
          <Label
            htmlFor="fullName"
            className="text-[10px] font-bold uppercase tracking-[0.32px] text-muted-foreground"
          >
            Full Name
          </Label>
          <Input
            id="fullName"
            required
            placeholder="Enter your full name"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            size="lg"
          />
        </div>

        <div className="space-y-1.5">
          <Label
            htmlFor="email"
            className="text-[10px] font-bold uppercase tracking-[0.32px] text-muted-foreground"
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
            size="lg"
          />
        </div>

        <div className="space-y-1.5">
          <Label
            htmlFor="phone"
            className="text-[10px] font-bold uppercase tracking-[0.32px] text-muted-foreground"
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
            size="lg"
          />
        </div>
      </div>

      <Separator className="bg-[#ebebeb]" />

      {/* Booking Summary */}
      <div className="space-y-3">
        <span className="text-[10px] text-muted-foreground font-semibold uppercase tracking-[0.32px] block">
          Booking Summary
        </span>

        <div className="rounded-xl border  bg-muted/30 divide-y divide overflow-hidden">
          <div className="flex justify-between items-center px-4 py-2.5 text-sm">
            <span className="text-muted-foreground">Dates</span>
            <span className="font-medium  text-right">
              {format(new Date(calendar.startingDate), "MMM d")} –{" "}
              {format(new Date(calendar.endingDate), "MMM d, yyyy")}
            </span>
          </div>

          {trip.prices.map((p) => {
            const qty = participants[p.id] ?? 0;
            if (qty <= 0) return null;
            return (
              <div
                key={p.id}
                className="flex justify-between items-center px-4 py-2.5 text-sm"
              >
                <span className="text-muted-foreground">
                  {p.name} <span className=" font-medium">×{qty}</span>
                </span>
                <span className="font-medium tabular-nums ">
                  €{toNum(p.price) * qty}
                </span>
              </div>
            );
          })}

          {trip.addons.map((a) => {
            const qty = addonQtys[a.id] ?? 0;
            if (qty <= 0) return null;
            return (
              <div
                key={a.id}
                className="flex justify-between items-center px-4 py-2.5 text-sm"
              >
                <span className="text-muted-foreground">
                  {a.label} <span className=" font-medium">×{qty}</span>
                </span>
                <span className="font-medium tabular-nums ">
                  €{toNum(a.price) * qty}
                </span>
              </div>
            );
          })}

          <div className="flex justify-between items-center px-4 py-3 bg-muted">
            <span className="font-semibold  text-sm">Total</span>
            <motion.span
              key={totalCost}
              initial={{ scale: 1.1 }}
              animate={{ scale: 1 }}
              className="text-base font-bold  tabular-nums"
            >
              €{totalCost}
            </motion.span>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Step 4: Success ───────────────────────────────────────────────────────────

function Step4Success({
  trip,
  calendar,
  totalCost,
  fullName,
  email,
  onClose,
}: {
  trip: TripData;
  calendar: CalendarItem;
  totalCost: number;
  fullName: string;
  email: string;
  onClose?: () => void;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.4, ease: "easeOut" }}
      className="flex flex-col items-center justify-center text-center py-10 space-y-5"
    >
      <motion.div
        initial={{ scale: 0 }}
        animate={{ scale: 1 }}
        transition={{ type: "spring", stiffness: 200, damping: 15, delay: 0.1 }}
      >
        <CheckCircle className="w-14 h-14 text-primary" />
      </motion.div>

      <div className="space-y-1.5">
        <h3 className="text-xl font-semibold tracking-tight ">
          Booking Request Submitted!
        </h3>
        <p className="text-muted-foreground leading-relaxed max-w-xs text-sm">
          Thank you, <strong className="">{fullName}</strong>. Your request is{" "}
          <strong className="text-primary uppercase text-xs font-bold">
            Pending Approval
          </strong>
          . We'll email <strong className="">{email}</strong> once confirmed.
        </p>
      </div>

      <div className="w-full rounded-xl border  bg-muted/30 divide-y divide overflow-hidden text-sm text-left">
        <div className="flex justify-between items-center px-4 py-2.5">
          <span className="text-muted-foreground">Trip</span>
          <span className="font-medium text-right ">{trip.title}</span>
        </div>
        <div className="flex justify-between items-center px-4 py-2.5">
          <span className="text-muted-foreground">Dates</span>
          <span className="font-medium text-right ">
            {format(new Date(calendar.startingDate), "MMM d")} –{" "}
            {format(new Date(calendar.endingDate), "MMM d, yyyy")}
          </span>
        </div>
        <div className="flex justify-between items-center px-4 py-3 bg-muted">
          <span className="font-semibold ">Total</span>
          <span className="font-bold  tabular-nums">€{totalCost}</span>
        </div>
      </div>

      <Button onClick={onClose}>Close Window</Button>
    </motion.div>
  );
}

// ─── Root BookingWizard ────────────────────────────────────────────────────────

export default function BookingWizard({
  trip,
  initialCalendarId = "",
  onSuccess,
  onClose,
}: BookingWizardProps) {
  // ── State ──────────────────────────────────────────────────────────────────
  const [currentStep, setCurrentStep] = useState<number>(1);
  const [direction, setDirection] = useState<number>(1);
  const [showSuccess, setShowSuccess] = useState<boolean>(false);
  const [panelHeight, setPanelHeight] = useState<number>(0);

  const [selectedCalendarId, setSelectedCalendarId] =
    useState<string>(initialCalendarId);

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
  const participantCost = trip.prices.reduce(
    (sum, p) => sum + toNum(p.price) * (participants[p.id] ?? 0),
    0,
  );
  const addonCost = trip.addons.reduce(
    (sum, a) => sum + toNum(a.price) * (addonQtys[a.id] ?? 0),
    0,
  );
  const totalCost = participantCost + addonCost;
  const TOTAL_STEPS = 3;

  // ── Navigation ─────────────────────────────────────────────────────────────
  function goToStep(next: number) {
    setDirection(next > currentStep ? 1 : -1);
    setCurrentStep(next);
  }

  function handleDateSelect(calId: string) {
    setSelectedCalendarId(calId);
    goToStep(2);
  }

  function handleBack() {
    if (currentStep > 1) goToStep(currentStep - 1);
  }

  function handleNext() {
    if (currentStep === 1) {
      if (!selectedCalendarId) {
        toast.error("Please select a date first");
        return;
      }
      goToStep(2);
    } else if (currentStep === 2) {
      if (totalParticipants <= 0) {
        toast.error("Please select at least one participant");
        return;
      }
      goToStep(3);
    }
  }

  function handleParticipantChange(priceId: string, inc: boolean) {
    const current = participants[priceId] ?? 0;
    if (inc && totalParticipants >= availableSpots) {
      toast.warning(`Cannot exceed ${availableSpots} participants.`);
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
      onSuccess?.();
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "Failed to submit booking";
      toast.error(message);
    }
  }

  // ── Can advance? ───────────────────────────────────────────────────────────
  const canAdvance =
    currentStep === 1
      ? !!selectedCalendarId
      : currentStep === 2
        ? totalParticipants > 0
        : true;

  // ── Render ─────────────────────────────────────────────────────────────────
  if (showSuccess && selectedCalendar) {
    return (
      <div className="px-6 py-6">
        <Step4Success
          trip={trip}
          calendar={selectedCalendar}
          totalCost={totalCost}
          fullName={fullName}
          email={email}
          onClose={onClose}
        />
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full overflow-hidden">
      {/* ── Scrollable Content ─────────────────────────────────────────── */}
      <div className="flex-1 overflow-y-auto px-6 py-6">
        {/* Minimal step header */}
        <StepHeader currentStep={currentStep} onBack={handleBack} />

        {/* Animated step content */}
        <motion.div
          animate={{ height: panelHeight || "auto" }}
          transition={{ type: "spring", duration: 0.4, bounce: 0 }}
          style={{ position: "relative", overflow: "hidden" }}
        >
          <AnimatePresence custom={direction} mode="sync" initial={false}>
            <SlideStep
              key={currentStep}
              direction={direction}
              onHeightReady={(h) => setPanelHeight(h)}
            >
              {currentStep === 1 && (
                <Step1DateSelection
                  calendars={trip.calendars}
                  selectedCalendarId={selectedCalendarId}
                  onSelect={handleDateSelect}
                />
              )}
              {currentStep === 2 && selectedCalendar && (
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
              {currentStep === 3 && selectedCalendar && (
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
            </SlideStep>
          </AnimatePresence>
        </motion.div>
      </div>

      {/* ── Drawer Footer Actions ──────────────────────────────────────── */}
      <div className="shrink-0 px-6 py-4 border-t">
        {currentStep < TOTAL_STEPS ? (
          <Button
            className="w-full"
            size="lg"
            variant="default"
            disabled={!canAdvance}
            onClick={handleNext}
          >
            {currentStep === 1 ? "Continue" : "Next"}
            <ArrowRight className="w-4 h-4 ml-1.5" />
          </Button>
        ) : (
          <Button
            className="w-full"
            size="lg"
            variant="default"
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
                <ArrowRight className="w-4 h-4 ml-1.5" />
              </>
            )}
          </Button>
        )}
      </div>
    </div>
  );
}
