import { Link } from "@tanstack/react-router";
import { Sparkles } from "lucide-react";
import { CalendarPlus, CalendarX } from "reicon-react";
import { Badge } from "@/components/ui/badge";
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
import {
	activeLabel,
	CALENDAR_STATUS_STYLES,
	type CalendarActivityStatus,
	calendarItem,
	TripCalendarBody,
	type TripCalendarOverview,
	type TripCalendarView,
	upcomingLabel,
} from "@/components/ui/trip-calendar";
import { cn } from "@/lib/utils";
import { useActiveNextTripsData } from "../hooks/use-active-next-trips-data";

type CalendarOverview = TripCalendarOverview;

type ActivityItem = {
	tripId: string;
	tripTitle: string;
	active: boolean;
	status: CalendarActivityStatus;
	calendar: TripCalendarView;
};

const CARD_WIDTH = "w-[225px]";

function buildItems(trips: CalendarOverview[]): ActivityItem[] {
	return trips
		.flatMap((trip): ActivityItem[] => {
			const item = calendarItem(trip);
			if (!item) return [];
			return [
				{
					tripId: trip.tripId,
					tripTitle: trip.tripTitle,
					...item,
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

function ActivityStoryCard({ item }: { item: ActivityItem }) {
	const { calendar, status } = item;
	const style = CALENDAR_STATUS_STYLES[status];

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

						<TripCalendarBody calendar={calendar} />
					</CardContent>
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
