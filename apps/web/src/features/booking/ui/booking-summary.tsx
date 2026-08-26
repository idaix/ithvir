import { format } from "date-fns";
import { motion } from "motion/react";
import { formatCurrency } from "@/lib/utils";
import type { CalendarItem, TripData } from "../types";

function toNum(v: unknown) {
	return Number(v);
}

type BookingSummaryProps = {
	trip: TripData;
	calendar: CalendarItem;
	participants: Record<string, number>;
	addonQtys: Record<string, number>;
	totalCost: number;
};

function formatAgeRange(
	minAge: number | null | undefined,
	maxAge: number | null | undefined,
) {
	if (
		minAge !== null &&
		minAge !== undefined &&
		maxAge !== null &&
		maxAge !== undefined
	) {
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

export function BookingSummary({
	trip,
	calendar,
	participants,
	addonQtys,
	totalCost,
}: BookingSummaryProps) {
	return (
		<div className="divide-y overflow-hidden rounded-xl border bg-muted/30">
			<div className="flex items-center justify-between px-4 py-2.5 text-sm">
				<span className="text-muted-foreground">Dates</span>
				<span className="text-right font-medium">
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
						className="flex items-center justify-between px-4 py-2.5 text-sm"
					>
						<span className="text-muted-foreground">
							{`${p.name} ${formatAgeRange(p.minAge, p.maxAge)}`.trim()}{" "}
							<span className="font-medium">×{qty}</span>
						</span>
						<span className="font-medium tabular-nums">
							{formatCurrency({
								amount: toNum(p.price) * qty,
								locale: "fr-DZ",
								currency: "DZD",
							})}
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
						className="flex items-center justify-between px-4 py-2.5 text-sm"
					>
						<span className="text-muted-foreground">
							{a.label} <span className="font-medium">×{qty}</span>
						</span>
						<span className="font-medium tabular-nums">
							{formatCurrency({
								amount: toNum(a.price) * qty,
								locale: "fr-DZ",
								currency: "DZD",
							})}
						</span>
					</div>
				);
			})}

			<div className="flex items-center justify-between bg-muted px-4 py-3">
				<span className="font-semibold text-sm">Total</span>
				<motion.span
					key={totalCost}
					initial={{ scale: 1.1 }}
					animate={{ scale: 1 }}
					className="font-bold text-base tabular-nums"
				>
					{formatCurrency({
						amount: totalCost,
						locale: "fr-DZ",
						currency: "DZD",
					})}
				</motion.span>
			</div>
		</div>
	);
}
