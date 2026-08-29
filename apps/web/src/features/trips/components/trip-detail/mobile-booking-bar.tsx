import { format } from "date-fns";
import { fr } from "date-fns/locale";
import { Button } from "@/components/ui/button";
import type { TripCalendar } from "@/features/trips/type";
import { formatCurrency } from "@/lib/utils";

interface TripMobileBookingBarProps {
	startingPrice: number | null;
	nextCalendar?: TripCalendar;
	onBookNow: (calendarId: string) => void;
}

export default function TripMobileBookingBar({
	startingPrice,
	nextCalendar,
	onBookNow,
}: TripMobileBookingBarProps) {
	return (
		<div className="fixed right-0 bottom-0 left-0 z-50 rounded-t-lg border-border/60 border-t bg-background px-4 py-2 shadow-[0_-4px_20px_rgba(0,0,0,0.08)] lg:hidden">
			<div className="flex items-center justify-between gap-4">
				<div className="min-w-0">
					{startingPrice !== null && (
						<div>
							<p className="">From</p>
							<span className="font-bold text-foreground text-xl">
								{formatCurrency({
									amount: startingPrice,
									locale: "fr-DZ",
									currency: "DZD",
								})}
							</span>
							<span className="text-muted-foreground text-sm"> per person</span>
						</div>
					)}
					{nextCalendar && (
						<div className="truncate text-muted-foreground text-xs">
							Next :{" "}
							{format(new Date(nextCalendar.startingDate), "d MMM", {
								locale: fr,
							})}
						</div>
					)}
				</div>
				<Button
					variant="default"
					size={"lg"}
					onClick={() => nextCalendar && onBookNow(nextCalendar.id)}
					disabled={!nextCalendar}
				>
					Book Now
				</Button>
			</div>
		</div>
	);
}
