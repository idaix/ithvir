import type { VariantProps } from "class-variance-authority";
import {
	Activity,
	CalendarOff,
	Check,
	FileText,
	Flag,
	Globe,
	ImageOff,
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
import {
	activeLabel,
	CALENDAR_STATUS_STYLES,
	calendarItem,
	TripCalendarBody,
	upcomingLabel,
} from "@/components/ui/trip-calendar";
import type { TripSummary, TripSummaryWithCalendar } from "../type";

interface IParams {
	data: TripSummaryWithCalendar;
}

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

	// A trip can have several live/upcoming calendars now. Convert each raw
	// overview row into a display-ready item, drop empty ones, then surface
	// the running departure first and otherwise the soonest upcoming one —
	// the card only has room to tease one, the rest are visible in the sheet.
	const scheduleItems = useMemo(() => {
		return (data?.overviews ?? [])
			.map((overview) => calendarItem(overview))
			.filter((entry): entry is NonNullable<typeof entry> => Boolean(entry))
			.sort((a, b) => {
				if (a.status === "inProgress" && b.status !== "inProgress") return -1;
				if (b.status === "inProgress" && a.status !== "inProgress") return 1;
				return (
					new Date(a.calendar.startsAt).getTime() -
					new Date(b.calendar.startsAt).getTime()
				);
			});
	}, [data]);

	if (!data) return null;

	const primaryItem = scheduleItems[0] ?? null;
	const extraCount = scheduleItems.length - 1;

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
			</CardContent>

			{/* Per-calendar health strip — shows the running/soonest departure,
			    plus a count badge when the trip has more than one. */}
			<CardFooter className="border-t">
				{primaryItem ? (
					<div className="w-full space-y-2.5">
						<div className="flex items-center justify-between gap-2">
							<span className="truncate text-muted-foreground text-xs">
								{primaryItem.status === "inProgress"
									? activeLabel(primaryItem.calendar.endsAt)
									: upcomingLabel(primaryItem.calendar.startsAt)}
							</span>
							<div className="flex shrink-0 items-center gap-1.5">
								{extraCount > 0 && (
									<Badge variant="secondary" size="sm">
										+{extraCount} more
									</Badge>
								)}
								<Badge
									variant={CALENDAR_STATUS_STYLES[primaryItem.status].badge}
									size="sm"
								>
									{CALENDAR_STATUS_STYLES[primaryItem.status].label}
								</Badge>
							</div>
						</div>
						<TripCalendarBody calendar={primaryItem.calendar} />
					</div>
				) : (
					<span className="flex w-full items-center gap-1.5 py-1 text-muted-foreground text-xs">
						<CalendarOff className="size-3.5" />
						No upcoming dates
					</span>
				)}
			</CardFooter>
		</Card>
	);
};

export default TripCard;
