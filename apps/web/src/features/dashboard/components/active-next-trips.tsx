import { format } from "date-fns";
import { Activity, Flame, Users } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { BlockChart } from "@/components/ui/block-chart";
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
		return `In ${Math.max(1, Math.round(ms / HOUR_MS))}h`;
	}
	return `In ${Math.ceil(ms / DAY_MS)}d`;
}

function startInMs(iso: string | null): number {
	if (!iso) return 0;
	return Math.max(0, new Date(iso).getTime() - Date.now());
}

function formatDate(iso: string | null): string {
	if (!iso) return "";
	return format(new Date(iso), "MMM d");
}

function SeatMeta({
	bookedSeats,
	capacity,
	confirmedBookings,
}: {
	bookedSeats: number;
	capacity: number;
	confirmedBookings: number;
}) {
	return (
		<div className="flex flex-col gap-1.5">
			<BlockChart filled={bookedSeats} total={capacity} />
			<span className="text-[11px] text-muted-foreground leading-none tracking-wide">
				<span className="font-medium text-foreground">{bookedSeats}</span>/
				{capacity} spots · {confirmedBookings} booking
				{confirmedBookings !== 1 ? "s" : ""}
			</span>
		</div>
	);
}

/* ─── Trip Row ─── */

function TripRow({
	title,
	meta,
	badge,
}: {
	title: string;
	meta: React.ReactNode;
	badge?: React.ReactNode;
}) {
	return (
		<div className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-end sm:justify-between">
			<div className="min-w-0 flex-1 space-y-1">
				<p className="truncate font-medium text-sm">{title}</p>
				<div className="text-muted-foreground text-xs">{meta}</div>
			</div>
			{badge && <div className="shrink-0">{badge}</div>}
		</div>
	);
}

/* ─── Main Component ─── */

export function ActiveNextTrips({ trips }: { trips: CalendarOverview[] }) {
	const activeTrips = trips.filter((t) => t.activeCalendar);
	const upcomingTrips = trips.filter(
		(t) => !t.activeCalendar && t.nextCalendar,
	);
	const hasTrips = activeTrips.length > 0 || upcomingTrips.length > 0;

	const summaryText = !hasTrips
		? "No active or bookable trips at the moment."
		: [
				activeTrips.length > 0 ? `${activeTrips.length} in progress` : null,
				upcomingTrips.length > 0
					? `${upcomingTrips.length} accepting bookings`
					: null,
			]
				.filter(Boolean)
				.join(" · ");

	return (
		<CardFrame className="gap-0">
			<CardFrameHeader>
				<div className="flex items-center gap-2">
					<Flame className="size-4 text-muted-foreground" />
					<CardFrameTitle>Trips on the Move</CardFrameTitle>
				</div>
				<CardFrameDescription>{summaryText}</CardFrameDescription>
			</CardFrameHeader>

			<Card className="gap-0 overflow-hidden">
				<CardContent className="p-0">
					{!hasTrips ? (
						<p className="px-5 py-8 text-center text-muted-foreground text-sm">
							No active or scheduled trips. Add departure dates to your
							published trips to see them here.
						</p>
					) : (
						<div className="divide-y divide-border/60">
							{/* Active */}
							{activeTrips.length > 0 && (
								<section>
									<div className="bg-muted/50 px-5 py-1.5">
										<h4 className="font-semibold text-[10px] text-muted-foreground uppercase tracking-widest">
											Active Now
										</h4>
									</div>
									<div className="divide-y divide-border/60">
										{activeTrips.map((trip) => (
											<TripRow
												key={trip.tripId}
												title={trip.tripTitle}
												meta={
													<div className="space-y-1.5">
														<p className="text-xs">
															<span className="font-medium text-primary">
																Ends{" "}
																{formatDate(
																	trip.activeCalendar?.endsAt ?? null,
																)}
															</span>
														</p>
														{trip.activeCalendar && (
															<SeatMeta
																bookedSeats={trip.activeCalendar.bookedSeats}
																capacity={trip.activeCalendar.capacity}
																confirmedBookings={
																	trip.activeCalendar.confirmedBookings
																}
															/>
														)}
													</div>
												}
												badge={
													<Badge variant="success" size="sm">
														<Activity className="size-3" />
														Active
													</Badge>
												}
											/>
										))}
									</div>
								</section>
							)}

							{/* Upcoming */}
							{upcomingTrips.length > 0 && (
								<section>
									<div className="bg-muted/30 px-5 py-1.5">
										<h4 className="font-semibold text-[10px] text-muted-foreground uppercase tracking-widest">
											Future Departures
										</h4>
									</div>
									<div className="divide-y divide-border/60">
										{upcomingTrips.map((trip) => (
											<TripRow
												key={trip.tripId}
												title={trip.tripTitle}
												meta={
													<div className="space-y-1.5">
														<p className="text-xs">
															<span className="font-medium text-foreground">
																Starts{" "}
																{formatDate(
																	trip.nextCalendar?.startsAt ?? null,
																)}{" "}
																(
																{formatRelative(
																	startInMs(
																		trip.nextCalendar?.startsAt ?? null,
																	),
																)}
																)
															</span>
														</p>
														{trip.nextCalendar && (
															<SeatMeta
																bookedSeats={trip.nextCalendar.bookedSeats}
																capacity={trip.nextCalendar.capacity}
																confirmedBookings={
																	trip.nextCalendar.confirmedBookings
																}
															/>
														)}
													</div>
												}
												badge={
													trip.nextCalendar?.isFull ? (
														<Badge variant="warning" size="sm">
															<Users className="size-3" />
															Fully Booked
														</Badge>
													) : undefined
												}
											/>
										))}
									</div>
								</section>
							)}
						</div>
					)}
				</CardContent>
			</Card>
		</CardFrame>
	);
}
