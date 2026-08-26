import { format } from "date-fns";
import { CheckCircle } from "lucide-react";
import { motion } from "motion/react";
import { Button } from "@/components/ui/button";
import { formatCurrency } from "@/lib/utils";
import type { CalendarItem, TripData } from "../types";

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
			className="flex flex-col items-center justify-center space-y-5 py-10 text-center"
		>
			<motion.div
				initial={{ scale: 0 }}
				animate={{ scale: 1 }}
				transition={{ type: "spring", stiffness: 200, damping: 15, delay: 0.1 }}
			>
				<CheckCircle className="h-14 w-14 text-primary" />
			</motion.div>

			<div className="space-y-1.5">
				<h3 className="font-semibold text-xl tracking-tight">
					Booking Request Submitted!
				</h3>
				<p className="max-w-xs text-muted-foreground text-sm leading-relaxed">
					Thank you, <strong>{fullName}</strong>. Your request is{" "}
					<strong className="font-bold text-primary text-xs uppercase">
						Pending Approval
					</strong>
					. We'll email <strong>{email}</strong> once confirmed.
				</p>
			</div>

			<div className="w-full divide-y overflow-hidden rounded-xl border bg-muted/30 text-left text-sm">
				<div className="flex items-center justify-between px-4 py-2.5">
					<span className="text-muted-foreground">Trip</span>
					<span className="text-right font-medium">{trip.title}</span>
				</div>
				<div className="flex items-center justify-between px-4 py-2.5">
					<span className="text-muted-foreground">Dates</span>
					<span className="text-right font-medium">
						{format(new Date(calendar.startingDate), "MMM d")} –{" "}
						{format(new Date(calendar.endingDate), "MMM d, yyyy")}
					</span>
				</div>
				<div className="flex items-center justify-between bg-muted px-4 py-3">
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
