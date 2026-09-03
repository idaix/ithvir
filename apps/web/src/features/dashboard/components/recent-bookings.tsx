import { Link } from "@tanstack/react-router";
import { format } from "date-fns";
import { ArrowRight, History } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import {
	Card,
	CardFrame,
	CardFrameAction,
	CardFrameDescription,
	CardFrameHeader,
	CardFrameTitle,
	CardPanel,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import type { RouterOutputs } from "@/utils/trpc";
import { useRecentBookingsData } from "../hooks/use-recent-bookings-data";

export type RecentBooking =
	RouterOutputs["booking"]["listByOrganization"][number];

const STATUS_VARIANT: Record<
	RecentBooking["status"],
	"success" | "warning" | "secondary" | "error"
> = {
	CONFIRMED: "success",
	PENDING: "warning",
	CANCELLED: "secondary",
	REJECTED: "error",
};

const STATUS_LABEL: Record<RecentBooking["status"], string> = {
	CONFIRMED: "Confirmed",
	PENDING: "Pending",
	CANCELLED: "Cancelled",
	REJECTED: "Rejected",
};

function RecentBookingsSkeleton() {
	return (
		<CardFrame className="gap-0">
			<CardFrameHeader>
				<div className="flex items-center gap-2">
					<Skeleton className="size-4 rounded-sm" />
					<Skeleton className="h-4 w-28" />
				</div>
				<CardFrameDescription>
					<Skeleton className="h-4 w-40" />
				</CardFrameDescription>
			</CardFrameHeader>
			<Card className="gap-0">
				<CardPanel className="p-0">
					<ul className="divide-y">
						{[1, 2, 3].map((i) => (
							<li
								key={i}
								className="flex items-center justify-between gap-3 px-6 py-3"
							>
								<div className="min-w-0 space-y-1">
									<Skeleton className="h-4 w-28" />
									<Skeleton className="h-3 w-36" />
									<Skeleton className="h-3 w-20" />
								</div>
								<div className="flex shrink-0 flex-col items-end gap-1">
									<Skeleton className="h-5 w-16 rounded-full" />
									<Skeleton className="h-3 w-10" />
								</div>
							</li>
						))}
					</ul>
				</CardPanel>
			</Card>
		</CardFrame>
	);
}

export function RecentBookings() {
	const { bookings, isLoading } = useRecentBookingsData();
	if (isLoading) return <RecentBookingsSkeleton />;
	return (
		<CardFrame className="gap-0">
			<CardFrameHeader>
				<div className="flex items-center gap-2">
					<History className="size-4 text-muted-foreground" />
					<CardFrameTitle>Recent bookings</CardFrameTitle>
				</div>
				<CardFrameDescription>
					Latest booking requests across your trips.
				</CardFrameDescription>
				<CardFrameAction>
					<Link
						to="/dashboard/reservations"
						search={{ tripId: undefined }}
						className="inline-flex items-center gap-1 text-muted-foreground text-sm transition-colors hover:text-foreground"
					>
						View all
						<ArrowRight className="size-3.5" />
					</Link>
				</CardFrameAction>
			</CardFrameHeader>
			<Card className="gap-0">
				<CardPanel className="p-0">
					{bookings.length === 0 ? (
						<p className="p-6 text-center text-muted-foreground text-sm">
							No bookings yet. Share your trips to start receiving requests.
						</p>
					) : (
						<ul className="divide-y">
							{bookings.slice(0, 5).map((booking) => (
								<li
									key={booking.id}
									className="flex items-center justify-between gap-3 px-6 py-3"
								>
									<div className="min-w-0">
										<p className="truncate font-medium text-sm">
											{booking.fullName}
										</p>
										<p className="truncate text-muted-foreground text-xs">
											{booking.calendar.trip.title}
										</p>
										<p className="text-muted-foreground text-xs">
											{format(new Date(booking.createdAt), "MMM d, yyyy")}
										</p>
									</div>

									<div className="flex shrink-0 flex-col items-end gap-1">
										<Badge variant={STATUS_VARIANT[booking.status]} size="sm">
											{STATUS_LABEL[booking.status]}
										</Badge>
										<span className="text-muted-foreground text-xs tabular-nums">
											{booking.totalParticipants} seat
											{booking.totalParticipants !== 1 ? "s" : ""}
										</span>
									</div>
								</li>
							))}
						</ul>
					)}
				</CardPanel>
			</Card>
		</CardFrame>
	);
}
