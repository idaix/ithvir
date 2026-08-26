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
			<p className="text-muted-foreground text-sm leading-relaxed">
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
								"w-full rounded-xl border p-4 text-left transition-all",
								isSelected
									? "border-primary/50 bg-card"
									: "hover:border-primary/50 hover:bg-card/50",
								isDisabled ? "cursor-not-allowed opacity-40" : "cursor-pointer",
							].join(" ")}
						>
							<div className="flex items-center gap-3">
								<CalendarIcon
									className={`h-4 w-4 shrink-0 ${isSelected ? "" : "text-muted-foreground"}`}
								/>
								<div className="min-w-0 flex-1">
									<span className="block font-medium text-sm">
										{format(new Date(cal.startingDate), "MMM d")} –{" "}
										{format(new Date(cal.endingDate), "MMM d, yyyy")}
									</span>
									<span className="mt-0.5 block text-muted-foreground text-xs">
										{tripDays(cal.startingDate, cal.endingDate)} days
									</span>
								</div>
								<div className="flex items-center gap-1.5">
									<Users
										className={`h-3.5 w-3.5 ${isSelected ? "" : "text-muted-foreground"}`}
									/>
									<span
										className={`font-medium text-xs ${isSelected ? "" : "text-muted-foreground"}`}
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
