import { format } from "date-fns";
import { Activity, Gauge } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import {
	CardFrame,
	CardFrameDescription,
	CardFrameHeader,
	CardFrameTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from "@/components/ui/table";
import { formatCurrency } from "@/lib/utils";
import type { UpcomingDeparture } from "../business-pulse";
import { useTripPerformanceData } from "../hooks/use-trip-performance-data";

const DAY_MS = 86_400_000;
const HOUR_MS = 3_600_000;

const currencyFormatter = (amount: number) =>
	formatCurrency({ amount, currency: "DZD" });

function formatRelative(ms: number): string {
	if (ms < DAY_MS) {
		return `in ${Math.max(1, Math.round(ms / HOUR_MS))}h`;
	}
	return `in ${Math.ceil(ms / DAY_MS)}d`;
}

function formatDate(iso: string | null): string {
	if (!iso) return "";
	return format(new Date(iso), "MMM d");
}

function DepartureCell({ departure }: { departure: UpcomingDeparture | null }) {
	if (!departure) {
		return <span className="text-muted-foreground">No dates set</span>;
	}

	if (departure.isRunning) {
		return (
			<span className="inline-flex items-center gap-1.5 font-medium text-primary">
				<Activity className="size-3.5" />
				Active now · ends {formatDate(departure.endsAt)}
			</span>
		);
	}

	return (
		<span className="inline-flex items-center gap-1.5">
			<span className="font-medium">{formatDate(departure.startsAt)}</span>
			{departure.startsInMs !== null && (
				<span className="text-muted-foreground">
					{formatRelative(departure.startsInMs)}
				</span>
			)}
			{departure.isFull && (
				<Badge variant="warning" size="sm">
					Full
				</Badge>
			)}
		</span>
	);
}

function TripPerformanceSkeleton() {
	return (
		<CardFrame className="gap-0">
			<CardFrameHeader>
				<div className="flex items-center gap-2">
					<Skeleton className="size-4 rounded-sm" />
					<Skeleton className="h-4 w-32" />
				</div>
				<CardFrameDescription>
					<Skeleton className="h-4 w-64" />
				</CardFrameDescription>
			</CardFrameHeader>
			<Table variant="card">
				<TableHeader>
					<TableRow>
						<TableHead className="ps-6">
							<Skeleton className="h-3 w-10" />
						</TableHead>
						<TableHead>
							<Skeleton className="h-3 w-14" />
						</TableHead>
						<TableHead>
							<Skeleton className="h-3 w-16" />
						</TableHead>
						<TableHead>
							<Skeleton className="h-3 w-10" />
						</TableHead>
						<TableHead className="pe-6">
							<Skeleton className="h-3 w-24" />
						</TableHead>
					</TableRow>
				</TableHeader>
				<TableBody>
					{[1, 2, 3].map((i) => (
						<TableRow key={i}>
							<TableCell className="ps-6">
								<Skeleton className="h-4 w-36" />
							</TableCell>
							<TableCell>
								<Skeleton className="h-4 w-20" />
							</TableCell>
							<TableCell>
								<Skeleton className="h-4 w-24" />
							</TableCell>
							<TableCell>
								<Skeleton className="h-4 w-12" />
							</TableCell>
							<TableCell className="pe-6">
								<Skeleton className="h-4 w-28" />
							</TableCell>
						</TableRow>
					))}
				</TableBody>
			</Table>
		</CardFrame>
	);
}

export function TripPerformance() {
	const { rows, isLoading } = useTripPerformanceData();
	if (isLoading) return <TripPerformanceSkeleton />;
	return (
		<CardFrame className="gap-0">
			<CardFrameHeader>
				<div className="flex items-center gap-2">
					<Gauge className="size-4 text-muted-foreground" />
					<CardFrameTitle>Trip performance</CardFrameTitle>
				</div>
				<CardFrameDescription>
					Revenue, bookings and seats per trip, with the next departure.
				</CardFrameDescription>
			</CardFrameHeader>

			<Table variant="card">
				<TableHeader>
					<TableRow>
						<TableHead className="ps-6">Trip</TableHead>
						<TableHead>Revenue</TableHead>
						<TableHead>Bookings</TableHead>
						<TableHead>Seats</TableHead>
						<TableHead className="pe-6">Next departure</TableHead>
					</TableRow>
				</TableHeader>
				<TableBody>
					{rows.length === 0 ? (
						<TableRow>
							<TableCell
								colSpan={5}
								className="h-32 text-center text-muted-foreground"
							>
								No trips to report on yet. Create a trip to start tracking
								performance.
							</TableCell>
						</TableRow>
					) : (
						rows.map((row) => (
							<TableRow key={row.tripId}>
								<TableCell className="max-w-56 ps-6">
									<p className="truncate font-medium">{row.tripTitle}</p>
								</TableCell>
								<TableCell>
									<span className="tabular-nums">
										{currencyFormatter(row.confirmedRevenue)}
									</span>
								</TableCell>
								<TableCell>
									<span className="text-muted-foreground">
										<span className="font-medium text-foreground tabular-nums">
											{row.confirmedBookings}
										</span>{" "}
										confirmed
										<span className="mx-1.5">·</span>
										<span className="font-medium text-foreground tabular-nums">
											{row.pendingBookings}
										</span>{" "}
										pending
									</span>
								</TableCell>
								<TableCell>
									<span className="font-medium tabular-nums">
										{row.bookedSeats}
									</span>
									<span className="text-muted-foreground">
										{" "}
										/ {row.capacity}
									</span>
								</TableCell>
								<TableCell className="pe-6">
									<DepartureCell departure={row.nextDeparture} />
								</TableCell>
							</TableRow>
						))
					)}
				</TableBody>
			</Table>
		</CardFrame>
	);
}
