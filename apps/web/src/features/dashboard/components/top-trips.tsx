import {
	Card,
	CardFrame,
	CardFrameDescription,
	CardFrameHeader,
	CardFrameTitle,
	CardPanel,
} from "@/components/ui/card";
import { cn, formatCurrency } from "@/lib/utils";
import type { TopTrip } from "../business-pulse";

const currencyFormatter = (amount: number) =>
	formatCurrency({ amount, currency: "DZD" });

const RANK_STYLE: Record<number, string> = {
	0: "bg-primary text-primary-foreground",
	1: "bg-secondary text-secondary-foreground",
};

export function TopTrips({ trips }: { trips: TopTrip[] }) {
	return (
		<CardFrame className="gap-0">
			<CardFrameHeader>
				<CardFrameTitle>Top trips by revenue</CardFrameTitle>
				<CardFrameDescription>
					Your highest-performing trips.
				</CardFrameDescription>
			</CardFrameHeader>
			<Card className="gap-0">
				<CardPanel className="p-0">
					{trips.length === 0 ? (
						<p className="px-4 py-6 text-center text-muted-foreground text-sm">
							No confirmed revenue yet. Bookings will be ranked here once orders
							start coming in.
						</p>
					) : (
						<ul className="divide-y">
							{trips.map((trip, index) => (
								<li
									key={trip.tripId}
									className="flex items-center gap-3 px-6 py-3"
								>
									<span
										className={cn(
											"flex size-6 shrink-0 items-center justify-center rounded-md font-semibold text-xs tabular-nums",
											RANK_STYLE[index] ?? "bg-muted text-muted-foreground",
										)}
									>
										{index + 1}
									</span>

									<div className="min-w-0 flex-1">
										<p className="truncate font-medium text-sm">
											{trip.tripTitle}
										</p>
										<p className="text-muted-foreground text-xs">
											{trip.confirmedBookings} confirmed booking
											{trip.confirmedBookings !== 1 ? "s" : ""}
										</p>
									</div>

									<span className="shrink-0 font-semibold text-sm tabular-nums">
										{currencyFormatter(trip.confirmedRevenue)}
									</span>
								</li>
							))}
						</ul>
					)}
				</CardPanel>
			</Card>
		</CardFrame>
	);
}
