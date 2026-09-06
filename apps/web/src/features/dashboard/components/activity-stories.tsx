import { Link } from "@tanstack/react-router";
import { format, isToday } from "date-fns";
import { Sparkles } from "lucide-react";
import { Bill, BillCheck, BillX, CalendarPlus, CalendarX } from "reicon-react";
import { Badge } from "@/components/ui/badge";
import { SeatMeta } from "@/components/ui/block-chart";
import { Button } from "@/components/ui/button";
import {
	Card,
	CardContent,
	CardFooter,
	CardFrame,
	CardFrameDescription,
	CardFrameHeader,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { cn, formatCurrency } from "@/lib/utils";
import type { RouterOutputs } from "@/utils/trpc";
import { useActiveNextTripsData } from "../hooks/use-active-next-trips-data";

type CalendarOverview = RouterOutputs["trip"]["getCalendarOv"][number];

type ActivityStatus = "inProgress" | "live" | "soldOut";

type ActivityItem = {
	tripId: string;
	tripTitle: string;
	active: boolean;
	status: ActivityStatus;
	calendar: NonNullable<
		CalendarOverview["activeCalendar"] | CalendarOverview["nextCalendar"]
	>;
};

const CARD_WIDTH = "w-[225px]";

const STATUS_STYLES: Record<
	ActivityStatus,
	{
		label: string;
		badge: "default" | "success" | "warning" | "info";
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

function activeLabel(endsAt: string): string {
	const end = new Date(endsAt);
	return isToday(end) ? "Ends today" : `Ends ${format(end, "MMM d")}`;
}

function upcomingLabel(startsAt: string): string {
	const start = new Date(startsAt);
	return isToday(start) ? "Starts today" : `Starts ${format(start, "MMM d")}`;
}

function buildItems(trips: CalendarOverview[]): ActivityItem[] {
	return trips
		.flatMap((trip): ActivityItem[] => {
			const calendar = trip.activeCalendar ?? trip.nextCalendar;
			if (!calendar) return [];
			const active = Boolean(trip.activeCalendar);
			const status: ActivityStatus = active
				? "inProgress"
				: calendar.isFull
					? "soldOut"
					: "live";
			return [
				{
					tripId: trip.tripId,
					tripTitle: trip.tripTitle,
					active,
					status,
					calendar,
				},
			];
		})
		.sort((a, b) => {
			if (a.active !== b.active) return a.active ? -1 : 1;
			return (
				new Date(a.calendar.startsAt).getTime() -
				new Date(b.calendar.startsAt).getTime()
			);
		});
}

function BookingStat({
	icon,
	label,
	children,
}: {
	icon: React.ReactNode;
	label: string;
	children: number;
}) {
	return (
		<div className="flex flex-col items-center justify-center">
			<div className="flex items-center gap-1">
				{icon}
				<span className="font-semibold text-[10px] text-muted-foreground">
					{children}
				</span>
			</div>
			<span className="text-[10px] text-muted-foreground">{label}</span>
		</div>
	);
}

function ActivityStoryCard({ item }: { item: ActivityItem }) {
	const { calendar, status } = item;
	const style = STATUS_STYLES[status];

	return (
		<Link to="/dashboard/reservations" search={{ tripId: item.tripId }}>
			<CardFrame className={cn("p-1", style.accent)}>
				<CardFrameHeader className="flex flex-row flex-wrap items-center justify-between p-2">
					<CardFrameDescription className="text-xs">
						{status === "inProgress"
							? activeLabel(calendar.endsAt)
							: upcomingLabel(calendar.startsAt)}
					</CardFrameDescription>
					<Badge variant={style.badge} size="sm">
						{style.label}
					</Badge>
				</CardFrameHeader>
				<Card
					className={cn(
						"relative flex shrink-0 snap-start flex-col overflow-hidden transition-transform active:scale-[0.98]",
						CARD_WIDTH,
					)}
				>
					<CardContent className="space-y-3 p-2">
						<p className="mt-1.5 truncate font-medium text-[13px] text-foreground">
							{item.tripTitle}
						</p>

						<SeatMeta
							bookedSeats={calendar.bookedSeats}
							capacity={calendar.capacity}
						/>

						<div className="grid grid-cols-3 gap-1">
							<BookingStat
								label="Pending"
								icon={
									<Bill weight="Filled" className="size-3.5 text-warning" />
								}
							>
								{calendar.pendingBookings}
							</BookingStat>
							<BookingStat
								label="Confirmed"
								icon={
									<BillCheck
										weight="Filled"
										className="size-3.5 text-success"
									/>
								}
							>
								{calendar.confirmedBookings}
							</BookingStat>
							<BookingStat
								label="Canceled"
								icon={
									<BillX
										weight="Filled"
										className="size-3.5 text-destructive"
									/>
								}
							>
								{calendar.canceledBookings}
							</BookingStat>
						</div>
					</CardContent>
					<CardFooter className="p-2">
						<p className="w-full text-center font-semibold text-lg">
							{formatCurrency({
								amount: calendar.confirmedRevenue,
								currency: "DZD",
								locale: "ar",
							})}
						</p>
					</CardFooter>
				</Card>
			</CardFrame>
		</Link>
	);
}

function AddNewCard() {
	return (
		<Link
			to="/dashboard/trips"
			className={cn(
				"flex shrink-0 snap-start flex-col items-center justify-center gap-1.5 rounded-md border border-dashed bg-muted/75 px-3 text-center text-muted-foreground transition-transform active:scale-[0.98]",
				CARD_WIDTH,
			)}
		>
			<CalendarPlus className="size-5" weight="Filled" />
			<span className="font-medium text-foreground text-xs">
				Add new listing
			</span>
			<span className="text-[10px] leading-none">Manage departures</span>
		</Link>
	);
}

function EmptyActivities({ hasTrips }: { hasTrips: boolean }) {
	return (
		<div className="flex w-full flex-col items-center gap-2 rounded-md border border-dashed bg-muted/72 px-6 py-8 text-center">
			{hasTrips ? (
				<CalendarX weight="Filled" className="size-6 text-muted-foreground" />
			) : (
				<Sparkles className="size-4 text-muted-foreground" />
			)}
			<p className="font-medium text-foreground text-sm">
				{hasTrips ? "No active trips" : "No activities yet"}
			</p>
			<Button
				size="xs"
				variant={"outline"}
				className="mt-1"
				render={
					hasTrips ? (
						<Link to="/dashboard/trips">Complete creation</Link>
					) : (
						<Link
							to="/dashboard/trips/create/$tripId"
							params={{ tripId: "new" }}
						>
							Create activity
						</Link>
					)
				}
			/>
		</div>
	);
}

function ActivityStoriesSkeleton() {
	return (
		<section>
			<div className="-mx-4 flex scroll-pl-4 gap-3 overflow-x-auto px-4 pb-1">
				{[1, 2, 3, 4, 5, 6, 7].map((i) => (
					<CardFrame key={i} className="border-transparent bg-muted/40 p-1">
						<CardFrameHeader className="flex flex-row flex-wrap items-center justify-between p-2">
							<Skeleton className="h-3 w-16" />
							<Skeleton className="h-5 w-16 rounded-full" />
						</CardFrameHeader>
						<Card
							className={cn(
								"relative flex shrink-0 snap-start flex-col overflow-hidden",
								CARD_WIDTH,
							)}
						>
							<CardContent className="space-y-3 p-2">
								<Skeleton className="mt-1.5 h-3.5 w-10/12" />

								{/* SeatMeta Skeleton */}
								<div className="flex flex-col gap-1.5">
									<Skeleton className="h-6 w-full rounded-sm" />
									<Skeleton className="h-2.5 w-2/3" />
								</div>

								{/* Booking Stats Grid Skeleton */}
								<div className="grid grid-cols-3 gap-1">
									{[1, 2, 3].map((j) => (
										<div
											key={j}
											className="flex flex-col items-center justify-center gap-1.5 py-1"
										>
											<Skeleton className="h-3 w-8" />
											<Skeleton className="h-2 w-12" />
										</div>
									))}
								</div>
							</CardContent>
							<CardFooter className="p-2">
								<Skeleton className="mx-auto h-5 w-24" />
							</CardFooter>
						</Card>
					</CardFrame>
				))}
			</div>
		</section>
	);
}

export function ActivityStories({
	hasInitialData = false,
}: {
	hasInitialData?: boolean;
}) {
	const { trips, isLoading } = useActiveNextTripsData();

	if (isLoading) return <ActivityStoriesSkeleton />;

	const activityItems = buildItems(trips);

	return (
		<section>
			<div className="-mx-4 flex scroll-pl-4 overflow-x-auto px-4 pb-1">
				{activityItems.length > 0 ? (
					<div className="flex snap-x snap-mandatory gap-3">
						{activityItems.map((item) => (
							<ActivityStoryCard key={item.tripId} item={item} />
						))}
						<AddNewCard />
					</div>
				) : (
					<EmptyActivities hasTrips={hasInitialData} />
				)}
			</div>
		</section>
	);
}
