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
import { Input } from "@/components/ui/input-radix";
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

// ─── Stepper Primitives ────────────────────────────────────────────────────────

const STEP_LABELS = ["Date", "Guests", "Contact"];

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

function StepIndicator({
  step,
  currentStep,
  label,
}: {
  step: number;
  currentStep: number;
  label: string;
}) {
  const status =
    currentStep === step
      ? "active"
      : currentStep > step
        ? "complete"
        : "inactive";

  return (
    <div className="flex flex-col items-center gap-1.5">
      <motion.div
        animate={status}
        initial={false}
        variants={{
          inactive: {
            backgroundColor: "hsl(var(--muted))",
            borderColor: "hsl(var(--border))",
            scale: 1,
          },
          active: {
            backgroundColor: "hsl(var(--primary))",
            borderColor: "hsl(var(--primary))",
            scale: 1.05,
          },
          complete: {
            backgroundColor: "hsl(var(--primary))",
            borderColor: "hsl(var(--primary))",
            scale: 1,
          },
        }}
        transition={{ duration: 0.3, ease: "easeInOut" }}
        className="h-8 w-8 rounded-full border-2 flex items-center justify-center"
      >
        <AnimatePresence mode="wait">
          {status === "complete" ? (
            <motion.div
              key="check"
              initial={{ scale: 0, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0, opacity: 0 }}
              transition={{ duration: 0.2 }}
            >
              <svg
                className="w-3.5 h-3.5 text-primary-foreground"
                fill="none"
                stroke="currentColor"
                strokeWidth={2.5}
                viewBox="0 0 24 24"
              >
                <motion.path
                  initial={{ pathLength: 0 }}
                  animate={{ pathLength: 1 }}
                  transition={{ duration: 0.25, delay: 0.05 }}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M5 13l4 4L19 7"
                />
              </svg>
            </motion.div>
          ) : status === "active" ? (
            <motion.div
              key="dot"
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0 }}
              className="h-2.5 w-2.5 rounded-full bg-primary-foreground"
            />
          ) : (
            <motion.span
              key="num"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="text-xs font-semibold text-muted-foreground"
            >
              {step}
            </motion.span>
          )}
        </AnimatePresence>
      </motion.div>
      <span
        className={`text-[10px] font-semibold uppercase tracking-widest transition-colors duration-300 ${
          status !== "inactive" ? "text-primary" : "text-muted-foreground"
        }`}
      >
        {label}
      </span>
    </div>
  );
}

function StepConnector({ isComplete }: { isComplete: boolean }) {
  return (
    <div className="relative flex-1 h-0.5 bg-border rounded-full overflow-hidden mx-2 mb-5">
      <motion.div
        className="absolute inset-y-0 left-0 bg-primary rounded-full"
        initial={false}
        animate={{ width: isComplete ? "100%" : "0%" }}
        transition={{ duration: 0.4, ease: "easeInOut" }}
      />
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
    <div className="space-y-5">
      <div>
        <h3 className="text-lg font-semibold tracking-tight">Date</h3>
      </div>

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
              whileHover={!isDisabled ? { scale: 1.01 } : undefined}
              whileTap={!isDisabled ? { scale: 0.99 } : undefined}
              className={[
                "w-full text-left p-4 rounded-xl border transition-all",
                isSelected
                  ? "border-primary bg-primary/5"
                  : "border-border hover:border-primary/40 hover:bg-muted/30",
                isDisabled ? "opacity-40 cursor-not-allowed" : "cursor-pointer",
              ].join(" ")}
            >
              <div className="flex items-center gap-3">
                <CalendarIcon
                  className={`w-4 h-4 shrink-0 ${isSelected ? "text-primary" : "text-muted-foreground"}`}
                />
                <div className="flex-1 min-w-0">
                  <span className="font-medium text-foreground block text-sm">
                    {format(new Date(cal.startingDate), "MMM d")} –{" "}
                    {format(new Date(cal.endingDate), "MMM d, yyyy")}
                  </span>
                  <span className="text-xs text-muted-foreground block mt-0.5">
                    {tripDays(cal.startingDate, cal.endingDate)} days
                  </span>
                </div>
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
      <div className="space-y-1">
        <h3 className="text-lg font-semibold tracking-tight">Guests</h3>
        <p className="text-sm text-muted-foreground">
          {format(new Date(calendar.startingDate), "MMM d")} –{" "}
          {format(new Date(calendar.endingDate), "MMM d, yyyy")}
        </p>
      </div>

      {/* Pricing Tiers */}
      <div className="space-y-3">
        <span className="text-xs text-muted-foreground block">
          Tickets · {availableSpots} spots left
        </span>
        <div className="divide-y divide-border/40">
          {prices.map((p) => {
            const qty = participants[p.id] ?? 0;
            return (
              <div
                key={p.id}
                className="flex items-center justify-between py-3"
              >
                <div>
                  <span className="font-medium text-foreground block text-sm">
                    {p.name}
                  </span>
                  <span className="text-xs text-muted-foreground">
                    €{toNum(p.price)}
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    className="h-7 w-7 flex items-center justify-center rounded-full border border-border hover:bg-muted transition-colors disabled:opacity-30"
                    disabled={qty <= 0}
                    onClick={() => onParticipantChange(p.id, false)}
                  >
                    <Minus className="w-3 h-3" />
                  </button>
                  <motion.span
                    key={qty}
                    initial={{ scale: 1.4, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    className="font-semibold text-sm w-5 text-center tabular-nums"
                  >
                    {qty}
                  </motion.span>
                  <button
                    type="button"
                    className="h-7 w-7 flex items-center justify-center rounded-full border border-border hover:bg-muted transition-colors disabled:opacity-30"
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
          <span className="text-xs text-muted-foreground block">Add-ons</span>
          <div className="divide-y divide-border/40">
            {addons.map((a) => {
              const qty = addonQtys[a.id] ?? 0;
              return (
                <div
                  key={a.id}
                  className="flex items-center justify-between py-3"
                >
                  <div>
                    <span className="font-medium text-foreground block text-sm">
                      {a.label}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      €{toNum(a.price)}
                    </span>
                  </div>
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      className="h-7 w-7 flex items-center justify-center rounded-full border border-border hover:bg-muted transition-colors disabled:opacity-30"
                      disabled={qty <= 0}
                      onClick={() => onAddonChange(a.id, false)}
                    >
                      <Minus className="w-3 h-3" />
                    </button>
                    <motion.span
                      key={qty}
                      initial={{ scale: 1.4, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      className="font-semibold text-sm w-5 text-center tabular-nums"
                    >
                      {qty}
                    </motion.span>
                    <button
                      type="button"
                      className="h-7 w-7 flex items-center justify-center rounded-full border border-border hover:bg-muted transition-colors"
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
      <div>
        <h3 className="text-lg font-semibold tracking-tight">Contact</h3>
      </div>

      <div className="space-y-3">
        <div className="space-y-1.5">
          <Label
            htmlFor="fullName"
            className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground"
          >
            Full Name
          </Label>
          <Input
            id="fullName"
            required
            placeholder="Full name"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            className="h-10"
          />
        </div>

        <div className="space-y-1.5">
          <Label
            htmlFor="email"
            className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground"
          >
            Email Address
          </Label>
          <Input
            id="email"
            type="email"
            required
            placeholder="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="h-10"
          />
        </div>

        <div className="space-y-1.5">
          <Label
            htmlFor="phone"
            className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground"
          >
            Phone Number
          </Label>
          <Input
            id="phone"
            type="tel"
            required
            placeholder="Phone"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            className="h-10"
          />
        </div>
      </div>

      <Separator />

      {/* Booking Summary */}
      <div className="space-y-3">
        <span className="text-xs text-muted-foreground block">Summary</span>

        <div className="rounded-xl border border-border/50 bg-muted/20 divide-y divide-border/30 overflow-hidden">
          <div className="flex justify-between items-center px-4 py-2.5 text-sm">
            <span className="text-muted-foreground">Dates</span>
            <span className="font-medium text-foreground text-right">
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
                  {p.name}{" "}
                  <span className="text-foreground font-medium">×{qty}</span>
                </span>
                <span className="font-medium tabular-nums">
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
                  {a.label}{" "}
                  <span className="text-foreground font-medium">×{qty}</span>
                </span>
                <span className="font-medium tabular-nums">
                  €{toNum(a.price) * qty}
                </span>
              </div>
            );
          })}

          <div className="flex justify-between items-center px-4 py-3 bg-muted/30">
            <span className="font-semibold text-foreground text-sm">Total</span>
            <motion.span
              key={totalCost}
              initial={{ scale: 1.1 }}
              animate={{ scale: 1 }}
              className="text-base font-bold text-primary tabular-nums"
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
        <CheckCircle className="w-12 h-12 text-emerald-500" />
      </motion.div>

      <div className="space-y-1.5">
        <h3 className="text-xl font-semibold tracking-tight">Submitted</h3>
        <p className="text-muted-foreground leading-relaxed max-w-xs text-sm">
          We sent the confirmation to{" "}
          <strong className="text-foreground">{email}</strong>.
        </p>
      </div>

      <div className="w-full rounded-xl border border-border/50 bg-muted/20 divide-y divide-border/30 overflow-hidden text-sm text-left">
        <div className="flex justify-between items-center px-4 py-3 bg-muted/30">
          <span className="font-semibold text-foreground">Total</span>
          <span className="font-bold text-primary tabular-nums">
            €{totalCost}
          </span>
        </div>
      </div>

      <Button onClick={onClose} className="w-full h-10 rounded-xl">
        Close
      </Button>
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
  const [currentStep, setCurrentStep] = useState<number>(
    initialCalendarId ? 2 : 1,
  );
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
    <div className="flex h-full min-h-0 flex-col px-6 pt-6">
      <div className="flex-1 min-h-0 space-y-6 pb-28">
        {/* ── Step indicators ───────────────────────────────────────────────── */}
        <div className="flex items-center w-full">
          {STEP_LABELS.map((label, idx) => {
            const step = idx + 1;
            const isLast = step === TOTAL_STEPS;
            return (
              <div
                key={step}
                className="flex items-center flex-1 last:flex-none"
              >
                <StepIndicator
                  step={step}
                  currentStep={currentStep}
                  label={label}
                />
                {!isLast && <StepConnector isComplete={currentStep > step} />}
              </div>
            );
          })}
        </div>

        {/* ── Animated step content ─────────────────────────────────────────── */}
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

      {/* ── Footer navigation ─────────────────────────────────────────────── */}
      <div className="sticky bottom-0 z-20 -mx-6 mt-auto border-t border-border/60 bg-background/95 px-6 py-4 backdrop-blur supports-[backdrop-filter]:bg-background/80">
        <div
          className={`flex items-center gap-3 ${currentStep > 1 ? "justify-between" : "justify-end"}`}
        >
          {currentStep > 1 && (
            <Button
              variant="ghost"
              className="h-10 rounded-xl px-4"
              onClick={handleBack}
            >
              <ChevronLeft className="w-4 h-4 mr-1" />
              Back
            </Button>
          )}

          {currentStep < TOTAL_STEPS ? (
            <Button
              className="h-10 rounded-xl flex-1"
              disabled={!canAdvance}
              onClick={handleNext}
            >
              Continue
              <ArrowRight className="w-4 h-4 ml-1.5" />
            </Button>
          ) : (
            <Button
              className="h-10 rounded-xl flex-1 font-semibold"
              disabled={createBookingMutation.isPending}
              onClick={handleSubmit}
            >
              {createBookingMutation.isPending ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Sending…
                </>
              ) : (
                <>
                  Confirm
                  <ArrowRight className="w-4 h-4 ml-1.5" />
                </>
              )}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
