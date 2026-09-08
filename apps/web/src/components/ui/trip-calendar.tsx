import type { VariantProps } from "class-variance-authority";
import { format, isToday } from "date-fns";
import { Bill, BillCheck, BillX } from "reicon-react";
import type { badgeVariants } from "@/components/ui/badge";
import { BookingStat, SeatMeta } from "@/components/ui/block-chart";
import { formatCurrency } from "@/lib/utils";
import type { RouterOutputs } from "@/utils/trpc";

export type TripCalendarOverview =
	RouterOutputs["trip"]["getCalendarOv"][number];

export type TripCalendarView = NonNullable<
	TripCalendarOverview["activeCalendar"] | TripCalendarOverview["nextCalendar"]
>;

export type CalendarActivityStatus = "inProgress" | "live" | "soldOut";

export const CALENDAR_STATUS_STYLES: Record<
	CalendarActivityStatus,
	{
		label: string;
		badge: VariantProps<typeof badgeVariants>["variant"];
		accent: string;
	}
> = {
	inProgress: {
		label: "In Progress",
		badge: "success",
		accent: "bg-muted/75",
	},
	live: {
		label: "Live for Booking",
		badge: "info",
		accent: "bg-muted/75",
	},
	soldOut: {
		label: "Sold Out",
		badge: "warning",
		accent: "bg-muted-foreground/30",
	},
};

export function activeLabel(endsAt: string): string {
	const end = new Date(endsAt);
	return isToday(end) ? "Ends today" : `Ends ${format(end, "MMM d")}`;
}

export function upcomingLabel(startsAt: string): string {
	const start = new Date(startsAt);
	return isToday(start) ? "Starts today" : `Starts ${format(start, "MMM d")}`;
}

export function calendarStatus(
	active: boolean,
	view: TripCalendarView,
): CalendarActivityStatus {
	return active ? "inProgress" : view.isFull ? "soldOut" : "live";
}

export function calendarItem(overview: TripCalendarOverview): {
	active: boolean;
	status: CalendarActivityStatus;
	calendar: TripCalendarView;
} | null {
	const calendar = overview.activeCalendar ?? overview.nextCalendar;
	if (!calendar) return null;
	const active = Boolean(overview.activeCalendar);
	return { active, status: calendarStatus(active, calendar), calendar };
}

export function TripCalendarBody({ calendar }: { calendar: TripCalendarView }) {
	return (
		<div className="space-y-3">
			<SeatMeta
				bookedSeats={calendar.bookedSeats}
				capacity={calendar.capacity}
			/>

			<div className="grid grid-cols-3 gap-1">
				<BookingStat
					label="Pending"
					icon={<Bill weight="Filled" className="size-3.5 text-warning" />}
				>
					{calendar.pendingBookings}
				</BookingStat>
				<BookingStat
					label="Confirmed"
					icon={<BillCheck weight="Filled" className="size-3.5 text-success" />}
				>
					{calendar.confirmedBookings}
				</BookingStat>
				<BookingStat
					label="Canceled"
					icon={<BillX weight="Filled" className="size-3.5 text-destructive" />}
				>
					{calendar.canceledBookings}
				</BookingStat>
			</div>

			<p className="text-center font-semibold text-lg">
				{formatCurrency({
					amount: calendar.confirmedRevenue,
					currency: "DZD",
					locale: "ar",
				})}
			</p>
		</div>
	);
}
