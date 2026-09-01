import { format } from "date-fns";
import { Activity, CalendarClock, Users } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import {
	Card,
	CardContent,
	CardFrame,
	CardFrameDescription,
	CardFrameHeader,
	CardFrameTitle,
} from "@/components/ui/card";
import type { RouterOutputs } from "@/utils/trpc";

export type CalendarOverview = RouterOutputs["trip"]["getCalendarOv"][number];

const DAY_MS = 86_400_000;
const HOUR_MS = 3_600_000;

function formatRelative(ms: number): string {
	if (ms < DAY_MS) {
		return `in ${Math.max(1, Math.round(ms / HOUR_MS))}h`;
	}
	return `in ${Math.ceil(ms / DAY_MS)}d`;
}

function startInMs(iso: string | null): number {
	if (!iso) return 0;
	return Math.max(0, new Date(iso).getTime() - Date.now());
}

function formatDate(iso: string | null): string {
	if (!iso) return "";
	const date = new Date(iso);
	return format(date, "MMM d");
}

function Seats({
	bookedSeats,
	capacity,
	confirmedBookings,
}: {
	bookedSeats: number;
	capacity: number;
	confirmedBookings: number;
}) {
	return (
		<span className="text-muted-foreground text-xs">
			<span className="font-semibold text-foreground tabular-nums">
				{bookedSeats}
			</span>
			/{capacity} places · {confirmedBookings} booking
			{confirmedBookings !== 1 ? "s" : ""}
		</span>
	);
}

export function ActiveNextTrips({ trips }: { trips: CalendarOverview[] }) {
	const withDates = trips.filter((t) => t.activeCalendar || t.nextCalendar);

	return (
		<CardFrame className="gap-0">
			<CardFrameHeader>
				<div className="flex items-center gap-2">
					<CalendarClock className="size-4 text-muted-foreground" />
					<CardFrameTitle>Active & next trips</CardFrameTitle>
				</div>
				<CardFrameDescription>
					Trips running now and their next planning.
				</CardFrameDescription>
			</CardFrameHeader>
			<Card className="gap-0">
				<CardContent className="p-0">
					{withDates.length === 0 ? (
						<p className="px-6 py-6 text-center text-muted-foreground text-sm">
							No active or upcoming trips yet. Add dates to your published trips
							to see them here.
						</p>
					) : (
						<ul className="divide-y">
							{withDates.map((trip) => (
								<li
									key={trip.tripId}
									className="flex flex-col gap-2 px-6 py-4 sm:flex-row sm:items-center sm:justify-between"
								>
									<div className="min-w-0">
										<p className="truncate font-medium text-sm">
											{trip.tripTitle}
										</p>
										{trip.activeCalendar && (
											<p className="flex items-center gap-1.5 text-muted-foreground text-xs">
												<span className="inline-flex items-center gap-1 font-semibold text-primary">
													<Activity className="size-3" />
													Active now · ends{" "}
													{formatDate(trip.activeCalendar.endsAt)}
												</span>
												<Seats
													bookedSeats={trip.activeCalendar.bookedSeats}
													capacity={trip.activeCalendar.capacity}
													confirmedBookings={
														trip.activeCalendar.confirmedBookings
													}
												/>
											</p>
										)}
										{trip.nextCalendar && !trip.activeCalendar && (
											<p className="flex items-center gap-1.5 text-muted-foreground text-xs">
												<span className="inline-flex items-center gap-1 font-semibold">
													<CalendarClock className="size-3" />
													Next in{" "}
													{formatRelative(
														startInMs(trip.nextCalendar.startsAt),
													)}{" "}
													· {formatDate(trip.nextCalendar.startsAt)}
												</span>
												<Seats
													bookedSeats={trip.nextCalendar.bookedSeats}
													capacity={trip.nextCalendar.capacity}
													confirmedBookings={
														trip.nextCalendar.confirmedBookings
													}
												/>
											</p>
										)}
									</div>

									{trip.activeCalendar && (
										<Badge variant="success" size="sm" className="shrink-0">
											<Activity className="size-3" />
											Active
										</Badge>
									)}
									{trip.nextCalendar?.isFull && !trip.activeCalendar && (
										<Badge variant="warning" size="sm" className="shrink-0">
											<Users className="size-3" />
											Full
										</Badge>
									)}
								</li>
							))}
						</ul>
					)}
				</CardContent>
			</Card>
		</CardFrame>
	);
}
