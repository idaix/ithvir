import { format } from "date-fns";
import { Calendar as CalendarIcon, Users } from "lucide-react";
import { motion } from "motion/react";
import type { CalendarItem } from "../types";

function tripDays(start: string, end: string) {
  return Math.max(
    1,
    Math.round(
      (new Date(end).getTime() - new Date(start).getTime()) / 86_400_000,
    ),
  );
}

type StepDateSelectionProps = {
  calendars: CalendarItem[];
  selectedCalendarId: string;
  onSelect: (id: string) => void;
};

export function StepDateSelection({
  calendars,
  selectedCalendarId,
  onSelect,
}: StepDateSelectionProps) {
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
                  <span className="font-medium block text-sm">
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
