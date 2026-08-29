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
import { cn } from "@/lib/utils";
import type { UpcomingDeparture } from "../business-pulse";

const DAY_MS = 86_400_000;
const HOUR_MS = 3_600_000;

function formatRelative(ms: number): string {
	if (ms < DAY_MS) {
		return `in ${Math.max(1, Math.round(ms / HOUR_MS))}h`;
	}
	return `in ${Math.ceil(ms / DAY_MS)}d`;
}

function formatDate(iso: string | null): string {
	if (!iso) return "";
	const date = new Date(iso);
	return format(date, "MMM d");
}

export function UpcomingDepartures({
	departures,
}: {
	departures: UpcomingDeparture[];
}) {
	return (
		<CardFrame className="gap-0">
			<CardFrameHeader>
				<div className="flex items-center gap-2">
					<CalendarClock className="size-4 text-muted-foreground" />
					<CardFrameTitle>Upcoming departures</CardFrameTitle>
				</div>
				<CardFrameDescription>
					Trips running or starting soon.
				</CardFrameDescription>
			</CardFrameHeader>
			<Card className="gap-0">
				<CardContent className="p-0">
					{departures.length === 0 ? (
						<p className="px-6 py-6 text-center text-muted-foreground text-sm">
							No upcoming departures yet. Add dates to your published trips to
							see them here.
						</p>
					) : (
						<ul className="divide-y">
							{departures.map((departure) => (
								<li
									key={departure.tripId}
									className="flex items-center justify-between gap-3 px-6 py-3"
								>
									<div className="min-w-0">
										<p className="truncate font-medium text-sm">
											{departure.tripTitle}
										</p>
										<p className="flex items-center gap-1 text-muted-foreground text-xs">
											<span
												className={cn(
													"inline-flex items-center gap-1 font-semibold",
													departure.isRunning && "text-primary",
												)}
											>
												{departure.isRunning ? (
													<Activity className="size-3" />
												) : (
													<CalendarClock className="size-3" />
												)}
												{departure.isRunning
													? `Running now · ends ${formatDate(departure.endsAt)}`
													: `Starts ${formatDate(
															departure.startsAt,
														)} · ${formatRelative(departure.startsInMs ?? 0)}`}
											</span>
										</p>
									</div>

									{departure.isFull && (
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
