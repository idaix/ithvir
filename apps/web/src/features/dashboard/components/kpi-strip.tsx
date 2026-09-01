import { CalendarClock, Clock3, Users, Wallet } from "lucide-react";
import {
	Card,
	CardFrame,
	CardFrameHeader,
	CardFrameTitle,
	CardPanel,
} from "@/components/ui/card";
import { formatCurrency } from "@/lib/utils";
import type { BusinessPulse } from "../business-pulse";

const currencyFormatter = (amount: number) =>
	formatCurrency({ amount, currency: "DZD" });

function KpiStat({
	icon,
	label,
	value,
	hint,
}: {
	icon: React.ReactNode;
	label: string;
	value: React.ReactNode;
	hint?: React.ReactNode;
}) {
	return (
		<CardFrame>
			<CardFrameHeader>
				<CardFrameTitle>
					<div className="flex items-center gap-1.5 text-muted-foreground">
						{icon}
						<span className="font-medium text-xs">{label}</span>
					</div>
				</CardFrameTitle>
			</CardFrameHeader>
			<Card>
				<CardPanel className="flex flex-1 flex-col gap-1">
					<div className="font-semibold text-2xl tabular-nums tracking-tight">
						{value}
					</div>
					{hint && (
						<div className="mt-0.5 text-muted-foreground text-xs">{hint}</div>
					)}
				</CardPanel>
			</Card>
		</CardFrame>
	);
}

export function KpiStrip({ pulse }: { pulse: BusinessPulse }) {
	const remainingSeats = Math.max(
		0,
		pulse.totalCapacity - pulse.totalSeatsBooked,
	);

	return (
		<div className="grid auto-rows-min grid-cols-2 gap-4 lg:grid-cols-4">
			<KpiStat
				icon={<Wallet className="size-3.5" />}
				label="Confirmed revenue"
				value={currencyFormatter(pulse.totalConfirmedRevenue)}
				hint="Across all trips"
			/>
			<KpiStat
				icon={<Clock3 className="size-3.5" />}
				label="Pending bookings"
				value={pulse.totalPendingBookings}
				hint="Awaiting your response"
			/>
			<KpiStat
				icon={<CalendarClock className="size-3.5" />}
				label="Upcoming departures"
				value={pulse.upcomingDepartures.length}
				hint={`${pulse.tripsWithDates} trip${
					pulse.tripsWithDates !== 1 ? "s" : ""
				} with dates`}
			/>
			<KpiStat
				icon={<Users className="size-3.5" />}
				label="Seats"
				value={`${pulse.totalSeatsBooked} / ${pulse.totalCapacity}`}
				hint={`${remainingSeats} available`}
			/>
		</div>
	);
}
