import { Link } from "@tanstack/react-router";
import { format, isToday, isYesterday } from "date-fns";
import { ArrowRight } from "lucide-react";
import { InboxUnread } from "reicon-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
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
import { formatCurrency } from "@/lib/utils";
import type { RouterOutputs } from "@/utils/trpc";
import { useRecentBookingsData } from "../hooks/use-recent-bookings-data";

export type RecentBooking =
	RouterOutputs["booking"]["listByOrganization"][number];

// NOTE: `totalAmount` is not yet on the generated RouterOutputs type.
// Once the API returns it, drop this intersection and use RecentBooking directly.
export type Booking = RecentBooking & { totalAmount?: string };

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

function formatBookingDate(date: string | Date) {
	const d = new Date(date);
	if (isToday(d)) return "Today";
	if (isYesterday(d)) return "Yesterday";
	return format(d, "MMM d");
}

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
				<CardFrameAction>
					<Skeleton className="h-4 w-16" />
				</CardFrameAction>
			</CardFrameHeader>
			<Card className="gap-0">
				<CardPanel className="p-0">
					<ul className="divide-y">
						{[1, 2, 3].map((i) => (
							<li key={i} className="flex items-center gap-3 px-4 py-3">
								<Skeleton className="size-10 shrink-0 rounded-full" />
								<div className="min-w-0 flex-1 space-y-1.5">
									<Skeleton className="h-4 w-28" />
									<Skeleton className="h-3 w-36" />
									<Skeleton className="h-3 w-20" />
								</div>
								<div className="flex shrink-0 flex-col items-end gap-1.5">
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

	const pendingCount = bookings.filter((b) => b.status === "PENDING").length;

	return (
		<CardFrame className="gap-0">
			<CardFrameHeader>
				<div className="flex items-center gap-2">
					<InboxUnread className="size-4 text-muted-foreground" />
					<CardFrameTitle>Recent bookings</CardFrameTitle>
				</div>
				<CardFrameDescription>
					{pendingCount > 0 && `${pendingCount} waiting for response`}
				</CardFrameDescription>
				<CardFrameAction>
					<Button
						variant={"link"}
						size={"xs"}
						render={
							<Link to="/dashboard/reservations" search={{ tripId: undefined }}>
								View all
								<ArrowRight className="size-3.5" />
							</Link>
						}
					/>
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
								<li key={booking.id}>
									<BookingRow booking={booking} />
								</li>
							))}
						</ul>
					)}
				</CardPanel>
			</Card>
		</CardFrame>
	);
}

export function BookingRow({ booking }: { booking: Booking }) {
	const { trip } = booking.calendar;
	const thumbnail = trip.medias[0]?.url;
	const initials = booking.fullName
		.split(" ")
		.map((part) => part[0])
		.slice(0, 2)
		.join("")
		.toUpperCase();

	return (
		<Link
			to="/dashboard/reservations"
			search={{ tripId: booking.calendar.tripId }}
			key={booking.id}
			className="flex items-center gap-3 px-4 py-3 transition-colors"
		>
			<Avatar className="size-10 shrink-0 rounded-lg">
				<AvatarImage src={thumbnail} alt="" />
				<AvatarFallback className="rounded-lg text-xs">
					{initials}
				</AvatarFallback>
			</Avatar>

			<div className="min-w-0 flex-1">
				<p className="truncate font-medium text-sm">{booking.fullName}</p>
				<p className="truncate text-muted-foreground text-xs">{trip.title}</p>
				<p className="text-[11px] text-muted-foreground">
					{booking.totalParticipants} seat
					{booking.totalParticipants !== 1 ? "s" : ""} ·{" "}
					{formatBookingDate(booking.createdAt)}
				</p>
			</div>

			<div className="flex shrink-0 flex-col items-end gap-1">
				<Badge variant={STATUS_VARIANT[booking.status]} size="sm">
					{STATUS_LABEL[booking.status]}
				</Badge>
				<span className="text-muted-foreground text-xs tabular-nums">
					{booking.totalAmount
						? formatCurrency({
								amount: Number(booking.totalAmount),
								currency: "DZD",
								locale: "ar",
							})
						: "—"}
				</span>
			</div>
		</Link>
	);
}
