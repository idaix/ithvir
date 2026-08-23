import { format } from "date-fns";
import { CheckCircle } from "lucide-react";
import { motion } from "motion/react";
import { Button } from "@/components/ui/button";
import type { TripData, CalendarItem } from "../types";
import { formatCurrency } from "@/lib/utils";

type StepSuccessProps = {
  trip: TripData;
  calendar: CalendarItem;
  totalCost: number;
  fullName: string;
  email: string;
  onClose?: () => void;
};

export function StepSuccess({
  trip,
  calendar,
  totalCost,
  fullName,
  email,
  onClose,
}: StepSuccessProps) {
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
        <h3 className="text-xl font-semibold tracking-tight">
          Booking Request Submitted!
        </h3>
        <p className="text-muted-foreground leading-relaxed max-w-xs text-sm">
          Thank you, <strong>{fullName}</strong>. Your request is{" "}
          <strong className="text-primary uppercase text-xs font-bold">
            Pending Approval
          </strong>
          . We'll email <strong>{email}</strong> once confirmed.
        </p>
      </div>

      <div className="w-full rounded-xl border bg-muted/30 divide-y overflow-hidden text-sm text-left">
        <div className="flex justify-between items-center px-4 py-2.5">
          <span className="text-muted-foreground">Trip</span>
          <span className="font-medium text-right">{trip.title}</span>
        </div>
        <div className="flex justify-between items-center px-4 py-2.5">
          <span className="text-muted-foreground">Dates</span>
          <span className="font-medium text-right">
            {format(new Date(calendar.startingDate), "MMM d")} –{" "}
            {format(new Date(calendar.endingDate), "MMM d, yyyy")}
          </span>
        </div>
        <div className="flex justify-between items-center px-4 py-3 bg-muted">
          <span className="font-semibold">Total</span>
          <span className="font-bold tabular-nums">
            {formatCurrency({
              amount: totalCost,
              locale: "fr-DZ",
              currency: "DZD",
            })}
          </span>
        </div>
      </div>

      <Button onClick={onClose}>Close Window</Button>
    </motion.div>
  );
}
