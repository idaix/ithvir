import { format } from "date-fns";
import { Calendar as CalendarIcon, Minus, Plus } from "lucide-react";
import { motion } from "motion/react";
import type { CalendarItem, PriceItem, AddonItem } from "../types";
import { formatCurrency } from "@/lib/utils";
import { Button } from "@/components/ui/button";

function toNum(v: unknown) {
  return Number(v);
}

type StepParticipantsProps = {
  calendar: CalendarItem;
  prices: PriceItem[];
  addons: AddonItem[];
  participants: Record<string, number>;
  addonQtys: Record<string, number>;
  totalParticipants: number;
  onParticipantChange: (id: string, inc: boolean) => void;
  onAddonChange: (id: string, inc: boolean) => void;
};

function CounterRow({
  label,
  price,
  qty,
  onInc,
  onDec,
  incDisabled,
}: {
  label: string;
  price: number;
  qty: number;
  onInc: () => void;
  onDec: () => void;
  incDisabled?: boolean;
}) {
  return (
    <div className="flex items-center justify-between py-3">
      <div>
        <span className="font-medium block text-sm">{label}</span>
        <span className="text-xs text-muted-foreground">
          {formatCurrency({
            amount: price,
            locale: "fr-DZ",
            currency: "DZD",
          })}
        </span>
      </div>
      <div className="flex items-center gap-3">
        <Button
          type="button"
          variant="outline"
          disabled={qty <= 0}
          onClick={onDec}
        >
          <Minus className="w-3 h-3" />
        </Button>
        <motion.span
          key={qty}
          initial={{ scale: 1.4, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="font-semibold text-sm w-5 text-center tabular-nums"
        >
          {qty}
        </motion.span>
        <Button
          type="button"
          variant="outline"
          disabled={incDisabled}
          onClick={onInc}
        >
          <Plus className="w-3 h-3" />
        </Button>
      </div>
    </div>
  );
}

function formatAgeRange(minAge: number | null | undefined, maxAge: number | null | undefined) {
  if (minAge !== null && minAge !== undefined && maxAge !== null && maxAge !== undefined) {
    return `(${minAge}–${maxAge} years)`;
  }
  if (minAge !== null && minAge !== undefined) {
    return `(${minAge}+ years)`;
  }
  if (maxAge !== null && maxAge !== undefined) {
    return `(Up to ${maxAge} years)`;
  }
  return "";
}

export function StepParticipants({
  calendar,
  prices,
  addons,
  participants,
  addonQtys,
  totalParticipants,
  onParticipantChange,
  onAddonChange,
}: StepParticipantsProps) {
  const availableSpots = calendar.availablePlaces;
  const atCapacity = totalParticipants >= availableSpots;

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-1.5 text-[10px] text-primary font-semibold uppercase tracking-[0.32px]">
        <CalendarIcon className="w-3 h-3" />
        <span>
          {format(new Date(calendar.startingDate), "MMMM d")} –{" "}
          {format(new Date(calendar.endingDate), "MMM d, yyyy")}
        </span>
      </div>

      <div className="space-y-3">
        <span className="text-[10px] text-muted-foreground font-semibold uppercase tracking-[0.32px] block">
          Tickets — {availableSpots} spots available
        </span>
        <div className="divide-y divide-[#ebebeb]">
          {prices.map((p) => (
            <CounterRow
              key={p.id}
              label={`${p.name} ${formatAgeRange(p.minAge, p.maxAge)}`.trim()}
              price={toNum(p.price)}
              qty={participants[p.id] ?? 0}
              incDisabled={atCapacity}
              onInc={() => onParticipantChange(p.id, true)}
              onDec={() => onParticipantChange(p.id, false)}
            />
          ))}
        </div>
      </div>

      {addons.length > 0 && (
        <div className="space-y-3">
          <span className="text-[10px] text-muted-foreground font-semibold uppercase tracking-[0.32px] block">
            Add-ons
          </span>
          <div className="divide-y">
            {addons.map((a) => (
              <CounterRow
                key={a.id}
                label={a.label}
                price={toNum(a.price)}
                qty={addonQtys[a.id] ?? 0}
                onInc={() => onAddonChange(a.id, true)}
                onDec={() => onAddonChange(a.id, false)}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
