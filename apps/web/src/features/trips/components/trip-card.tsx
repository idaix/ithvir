import type { VariantProps } from "class-variance-authority";
import { format } from "date-fns";
import {
	Activity,
	Calendar,
	CalendarOff,
	Check,
	Clock,
	Eye,
	FileText,
	Flag,
	Globe,
	ImageOff,
	Users,
} from "lucide-react";
import { type ReactNode, useMemo } from "react";
import { Badge, type badgeVariants } from "@/components/ui/badge";
import {
	Card,
	CardContent,
	CardFooter,
	CardHeader,
	CardTitle,
} from "@/components/ui/card";
import type { TripSummary, TripSummaryWithStats } from "../type";

interface IParams {
	data: TripSummaryWithStats;
}

const DAY_MS = 86_400_000;
const HOUR_MS = 3_600_000;

interface Alert {
	label: string;
	variant: VariantProps<typeof badgeVariants>["variant"];
	icon: ReactNode;
}

const formatStartsIn = (startsInMs: number): string => {
	const ms = Math.max(0, startsInMs);
	if (ms < DAY_MS) {
		const hours = Math.max(1, Math.round(ms / HOUR_MS));
		return `Starts in ${hours}h`;
	}
	const days = Math.ceil(ms / DAY_MS);
	return `Starts in ${days} days`;
};

const formatBookingSummary = (
	stats: NonNullable<TripSummaryWithStats["stats"]>,
): string | null => {
	const parts: string[] = [];
	const { confirmed, pending } = stats.bookings;
	if (confirmed > 0) parts.push(`${confirmed} confirmed`);
	if (pending > 0) parts.push(`${pending} pending`);
	return parts.length > 0 ? parts.join(" · ") : null;
};

const statusConfig: Record<
	TripSummary["status"],
	{
		label: string;
		variant: VariantProps<typeof badgeVariants>["variant"];
		icon: ReactNode;
	}
> = {
	DRAFT: {
		label: "Draft",
		variant: "secondary",
		icon: <FileText />,
	},
	PUBLISHED: {
		label: "Published",
		variant: "success",
		icon: <Globe />,
	},
	IN_PROGRESS: {
		label: "In Progress",
		variant: "warning",
		icon: <Activity />,
	},
	COMPLETED: {
		label: "Completed",
		variant: "default",
		icon: <Check />,
	},
	ARCHIVED: {
		label: "Archived",
		variant: "secondary",
		icon: <Flag />,
	},
};

const TripCard = ({ data }: IParams) => {
	const coverImage = useMemo(
		() =>
			data?.medias
				.slice()
				.sort((a, b) => a.order - b.order)
				.find((m) => m.url)?.url ?? null,
		[data],
	);

	const destinationSummary = useMemo(() => {
		const cities =
			(data?.locations.DESTINATION ?? [])
				.map((d) => d.location.city)
				.filter((city): city is string => Boolean(city)) ?? [];

		const unique = [...new Set(cities)];

		if (unique.length === 0) return "No destinations yet";
		if (unique.length === 1) return unique[0];
		if (unique.length === 2) return unique.join(" → ");
		return `${unique[0]} → ${unique[unique.length - 1]} +${unique.length - 2}`;
	}, [data]);

	const lowestPrice = useMemo(() => {
		if (!data?.prices.length) return null;

		const nums = data.prices
			.map((p) => Number.parseFloat(p.price))
			.filter((n) => !Number.isNaN(n));

		return nums.length ? Math.min(...nums) : null;
	}, [data]);

	if (!data) return null;

	const now = new Date();
	const stats = data.stats;
	const nextDeparture = stats?.nextDeparture;

	const activeCalendars = (data.calendars ?? []).filter(
		(c) => c.status === "ACTIVE" || c.status === "FULL",
	);

	const startedCalendar = activeCalendars.find(
		(c) => new Date(c.startingDate) <= now && new Date(c.endingDate) >= now,
	);

	const hasStarted = !!startedCalendar;

	const allCompleted =
		activeCalendars.length > 0 &&
		activeCalendars.every((c) => new Date(c.endingDate) < now);

	const lastEndDate = allCompleted
		? activeCalendars
				.slice()
				.sort(
					(a, b) =>
						new Date(b.endingDate).getTime() - new Date(a.endingDate).getTime(),
				)[0]?.endingDate
		: null;

	const nextCalendar = activeCalendars.find(
		(c) => new Date(c.startingDate) > now,
	);

	const calendarTotal = stats?.calendars.total ?? 0;
	const cancelledTotal = stats?.calendars.cancelled ?? 0;
	const noLiveDates = stats
		? calendarTotal === 0 || cancelledTotal === calendarTotal
		: false;
	const hasEnded = stats
		? calendarTotal > 0 &&
			cancelledTotal < calendarTotal &&
			nextDeparture?.calendarId === null
		: false;

	const capacityLabel =
		stats && stats.calendars.capacity > 0
			? `${stats.calendars.bookedSeats} / ${stats.calendars.capacity} seats`
			: null;

	const bookingsLabel = stats ? formatBookingSummary(stats) : null;

	const viewsLabel =
		stats && stats.views.total > 0
			? `${stats.views.total} view${stats.views.total !== 1 ? "s" : ""}`
			: null;

	const alerts: Alert[] = [];
	if (stats) {
		if (data.status === "PUBLISHED") {
			if (noLiveDates) {
				alerts.push({
					label: "No dates",
					variant: "warning",
					icon: <CalendarOff />,
				});
			} else if (hasEnded) {
				alerts.push({
					label: "Ended",
					variant: "secondary",
					icon: <Check />,
				});
			}
		}
		if (nextDeparture?.isFull) {
			alerts.push({
				label: "Full",
				variant: "warning",
				icon: <Users />,
			});
		}
		if (stats.bookings.pending > 0) {
			alerts.push({
				label: `${stats.bookings.pending} pending`,
				variant: "info",
				icon: <Clock />,
			});
		}
	}

	let statusLine: ReactNode | null = null;
	if (stats) {
		if (nextDeparture?.isRunning) {
			statusLine = (
				<span className="flex items-center gap-1 font-semibold text-primary">
					<Activity className="size-3.5" />
					Running now
				</span>
			);
		} else if (
			nextDeparture?.startsInMs !== null &&
			nextDeparture?.startsInMs !== undefined
		) {
			statusLine = (
				<span className="flex items-center gap-1">
					<Calendar className="size-3.5" />
					{formatStartsIn(nextDeparture.startsInMs)}
				</span>
			);
		} else if (noLiveDates) {
			statusLine = (
				<span className="flex items-center gap-1">
					<CalendarOff className="size-3.5" />
					No dates
				</span>
			);
		} else if (lastEndDate) {
			statusLine = (
				<span className="flex items-center gap-1">
					<Check className="size-3.5" />
					Completed {format(new Date(lastEndDate), "MMM d, yyyy")}
				</span>
			);
		}
	} else if (allCompleted && lastEndDate) {
		statusLine = (
			<span className="flex items-center gap-1">
				<Check className="size-3.5" />
				Completed {format(new Date(lastEndDate), "MMM d, yyyy")}
			</span>
		);
	} else if (hasStarted && !allCompleted) {
		statusLine = (
			<span className="flex items-center gap-1">
				<Activity className="size-3.5" />
				Started {format(new Date(startedCalendar.startingDate), "MMM d, yyyy")}
			</span>
		);
	} else if (nextCalendar) {
		statusLine = (
			<span className="flex items-center gap-1">
				<Calendar className="size-3.5" />
				Next {format(new Date(nextCalendar.startingDate), "MMM d, yyyy")}
			</span>
		);
	}

	return (
		<Card className="group relative h-full cursor-pointer overflow-hidden transition-all duration-300">
			{/* Cover image */}
			<div className="relative h-44 overflow-hidden bg-muted sm:h-48">
				{coverImage ? (
					<img
						src={coverImage}
						alt={data.medias[0]?.alt ?? data.title}
						className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
					/>
				) : (
					<div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-muted text-muted-foreground">
						<ImageOff className="size-10 opacity-60" />
						<span className="font-medium text-xs">No cover image</span>
					</div>
				)}

				<div className="absolute inset-0 bg-linear-to-t from-black/60 via-black/10 to-transparent" />

				<Badge
					variant={statusConfig[data.status].variant}
					className="absolute top-3 right-3 bg-accent"
				>
					{statusConfig[data.status].icon} {statusConfig[data.status].label}
				</Badge>

				{lowestPrice !== null && (
					<div className="absolute bottom-3 left-3 text-white">
						<span className="font-medium text-xs opacity-70">from</span>
						<span className="ml-1 font-bold text-base">
							{/* SHOW PRICE IN DZD CURRENCY */}
							{lowestPrice.toLocaleString("en-US", {
								style: "currency",
								currency: "DZD",
							})}
						</span>
					</div>
				)}
			</div>

			{/* Content */}
			<CardHeader>
				<CardTitle>{data.title}</CardTitle>
			</CardHeader>
			<CardContent className="flex h-full flex-col gap-1.5">
				<p className="truncate font-medium text-muted-foreground text-xs">
					📍 {destinationSummary}
				</p>

				{statusLine && (
					<div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-muted-foreground text-xs">
						{statusLine}
					</div>
				)}
			</CardContent>
			{/* Compact health strip */}
			{stats &&
				(capacityLabel || bookingsLabel || viewsLabel || alerts.length > 0) && (
					<CardFooter className="border-t">
						<div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5">
							<div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
								{capacityLabel && (
									<span className="flex items-center gap-1 font-medium text-foreground tabular-nums">
										<Users className="size-3.5 text-muted-foreground" />
										{capacityLabel}
									</span>
								)}
								{bookingsLabel && (
									<span className="text-muted-foreground">{bookingsLabel}</span>
								)}
								{viewsLabel && (
									<span className="flex items-center gap-1 text-muted-foreground">
										<Eye className="size-3.5" />
										{viewsLabel}
									</span>
								)}
							</div>
							{alerts.length > 0 && (
								<div className="flex flex-wrap items-center gap-1">
									{alerts.map((alert) => (
										<Badge key={alert.label} variant={alert.variant} size="sm">
											{alert.icon}
											{alert.label}
										</Badge>
									))}
								</div>
							)}
						</div>
					</CardFooter>
				)}
		</Card>
	);
};

export default TripCard;
