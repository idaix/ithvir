import { useNavigate } from "@tanstack/react-router";
import type { VariantProps } from "class-variance-authority";
import {
	Activity,
	Archive,
	CalendarCheck,
	CalendarDays,
	Check,
	Clock,
	DollarSign,
	ExternalLink,
	Eye,
	FileText,
	Flag,
	Globe,
	Hash,
	ImageIcon,
	Image as ImageLucide,
	MapPin,
	MapPinned,
	Navigation,
	Pencil,
	Pin,
	Plus,
	Tag,
} from "lucide-react";
import { useState } from "react";
import { CollapsibleDescription } from "@/components/collapsible-description";
import { Badge, type badgeVariants } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import {
	Sheet,
	SheetClose,
	SheetFooter,
	SheetPanel,
	SheetPopup,
	SheetTitle,
} from "@/components/ui/sheet";
import {
	activeLabel,
	CALENDAR_STATUS_STYLES,
	calendarStatus,
	TripCalendarBody,
	type TripCalendarView,
	upcomingLabel,
} from "@/components/ui/trip-calendar";
import type { TripSummary, TripSummaryWithCalendar } from "../type";
import { DeleteTripDialog } from "./delete-trip-dialog";
import { LocationCard } from "./location-card";

interface TripDetailSheetProps {
	trip: TripSummaryWithCalendar | null;
	open: boolean;
	onOpenChange: (open: boolean) => void;
	onDelete?: (id: string) => void;
	isDeleting?: boolean;
}

const statusConfig: Record<
	TripSummary["status"],
	{
		label: string;
		variant: VariantProps<typeof badgeVariants>["variant"];
		icon: React.ReactNode;
	}
> = {
	DRAFT: {
		label: "Draft",
		variant: "outline",
		icon: <FileText className="h-3 w-3" />,
	},
	PUBLISHED: {
		label: "Published",
		variant: "success",
		icon: <Globe className="h-3 w-3" />,
	},
	IN_PROGRESS: {
		label: "In Progress",
		variant: "warning",
		icon: <Activity className="h-3 w-3" />,
	},
	COMPLETED: {
		label: "Completed",
		variant: "default",
		icon: <Check className="h-3 w-3" />,
	},
	ARCHIVED: {
		label: "Archived",
		variant: "secondary",
		icon: <Flag className="h-3 w-3" />,
	},
};

const formatPrice = (price: string, currency = "DZD") => {
	const num = Number.parseFloat(price);
	if (Number.isNaN(num)) return price;
	return num.toLocaleString("en-US", { style: "currency", currency });
};

const formatAgeRange = (
	minAge: number | null | undefined,
	maxAge: number | null | undefined,
) => {
	if (
		minAge !== null &&
		minAge !== undefined &&
		maxAge !== null &&
		maxAge !== undefined
	) {
		return `(${minAge}–${maxAge} years)`;
	}
	if (minAge !== null && minAge !== undefined) {
		return `(${minAge}+ years)`;
	}
	if (maxAge !== null && maxAge !== undefined) {
		return `(Up to ${maxAge} years)`;
	}
	return "";
};

export const TripDetailSheet = ({
	trip,
	open,
	onOpenChange,
	onDelete,
	isDeleting,
}: TripDetailSheetProps) => {
	const navigate = useNavigate();
	const [_copiedField, _setCopiedField] = useState<string | null>(null);

	if (!trip) return null;

	const status = statusConfig[trip.status];
	const isPublished = trip.status === "PUBLISHED";

	const coverImage =
		trip.medias.toSorted((a, b) => a.order - b.order).find((m) => m.url)?.url ??
		null;

	const _destinations = trip.locations.DESTINATION?.map((d) =>
		[d.location.city, d.location.country].filter(Boolean).join(", "),
	).filter(Boolean);

	const _departures = trip.locations.MEETING_POINT?.map((d) =>
		[d.location.city, d.location.country].filter(Boolean).join(", "),
	).filter(Boolean);

	const _allLocations = trip.locations?.DESTINATION.map((loc) => ({
		...loc,
		fullAddress: [loc.location.address, loc.location.city, loc.location.country]
			.filter(Boolean)
			.join(", "),
		coords: { lat: loc.location.latitude, lng: loc.location.longitude },
	}));

	const handleEdit = () => {
		onOpenChange(false);
		navigate({
			to: "/dashboard/trips/create/$tripId",
			params: { tripId: trip.id },
		});
	};

	const handlePreview = () => {
		navigate({
			to: "/$providerId/$productId",
			params: { productId: trip.slug, providerId: trip.organization.slug },
		});
	};

	const handleViewReservations = () => {
		onOpenChange(false);
		navigate({
			to: "/dashboard/reservations",
			search: { tripId: trip.id },
		});
	};

	const priceRange =
		trip.prices.length > 0
			? {
					min: Math.min(...trip.prices.map((p) => Number.parseFloat(p.price))),
					max: Math.max(...trip.prices.map((p) => Number.parseFloat(p.price))),
				}
			: null;

	const hasLocations =
		(trip.locations.MEETING_POINT && trip.locations.MEETING_POINT.length > 0) ||
		(trip.locations.DESTINATION && trip.locations.DESTINATION.length > 0);

	return (
		<Sheet open={open} onOpenChange={onOpenChange}>
			<SheetPopup
				side="right"
				variant="inset"
				className="w-full overflow-hidden sm:max-w-xl"
			>
				{/* Cover image */}
				<div className="relative h-52 shrink-0 overflow-hidden bg-muted">
					{coverImage ? (
						<img
							src={coverImage}
							alt={trip.title}
							className="h-full w-full object-cover"
						/>
					) : (
						<div className="flex h-full w-full flex-col items-center justify-center gap-2 text-muted-foreground">
							<ImageIcon className="h-10 w-10 opacity-40" />
							<span className="text-xs">No cover image</span>
						</div>
					)}
					<div className="absolute inset-0 bg-linear-to-t from-black/80 via-black/30 to-transparent" />
					<div className="absolute right-4 bottom-4 left-4">
						<div className="mb-2 flex items-center gap-2">
							<Badge variant={status.variant} className="bg-background">
								{status.icon}
								{status.label}
							</Badge>
							{isPublished && (
								<Badge variant="info" className="bg-background/30">
									<Eye className="h-3 w-3" />
									Live
								</Badge>
							)}
						</div>
						<SheetTitle className="line-clamp-2 font-bold text-white text-xl leading-snug">
							{trip.title}
						</SheetTitle>
					</div>
				</div>

				{/* Scrollable body */}
				<SheetPanel className="space-y-5">
					{/* ── Departure overview ────────────────────────────────────── */}
					{!isPublished && <ReadinessChecklist trip={trip} />}
					{isPublished && <PublishedOverview trip={trip} />}

					<Separator />

					{/* Description Section */}
					<Section icon={<Tag className="h-4 w-4" />} title="Description">
						{trip.description ? (
							<CollapsibleDescription description={trip.description} />
						) : (
							<EmptyState message="No description provided for this trip." />
						)}
					</Section>

					{/* Inclusions & Exclusions Section */}
					<Section
						icon={<Tag className="h-4 w-4" />}
						title="Inclusions & Exclusions"
					>
						{trip.included || trip.excluded ? (
							<div className="space-y-3">
								{trip.included && (
									<div>
										<p className="font-semibold text-xs">Included</p>
										<p className="whitespace-pre-line text-muted-foreground text-xs">
											{trip.included}
										</p>
									</div>
								)}
								{trip.excluded && (
									<div>
										<p className="font-semibold text-xs">Excluded</p>
										<p className="whitespace-pre-line text-muted-foreground text-xs">
											{trip.excluded}
										</p>
									</div>
								)}
							</div>
						) : (
							<EmptyState message="No inclusions or exclusions specified." />
						)}
					</Section>

					<Separator />

					{/* Advanced Locations Section */}
					<Section icon={<MapPin className="h-4 w-4" />} title="Locations">
						{hasLocations ? (
							<div className="space-y-3">
								{/* Meeting Points */}
								{trip.locations.MEETING_POINT?.length > 0 && (
									<div className="space-y-1.5">
										<p className="flex items-center gap-1.5 font-semibold text-[10px] text-muted-foreground uppercase tracking-wider">
											<Navigation className="h-3 w-3" />
											Meeting Points ({trip.locations.MEETING_POINT.length})
										</p>

										<div className="rounded-xl border bg-card">
											<div className="divide-y divide-border px-4">
												{trip.locations.MEETING_POINT.map((loc) => (
													<LocationCard
														key={loc.id}
														icon={<MapPinned className="h-3.5 w-3.5" />}
														city={loc.location.city}
														country={loc.location.country}
														address={loc.location.address}
													/>
												))}
											</div>
										</div>
									</div>
								)}

								{/* Destinations */}
								{trip.locations.DESTINATION?.length > 0 && (
									<div className="space-y-1.5">
										<p className="flex items-center gap-1.5 font-semibold text-[10px] text-muted-foreground uppercase tracking-wider">
											<Flag className="h-3 w-3" />
											Destinations ({trip.locations.DESTINATION.length})
										</p>

										<div className="rounded-xl border bg-card">
											<div className="divide-y divide-border px-4">
												{trip.locations.DESTINATION.map((loc) => (
													<LocationCard
														key={loc.id}
														icon={<Pin className="h-3.5 w-3.5" />}
														city={loc.location.city}
														country={loc.location.country}
														address={loc.location.address}
													/>
												))}
											</div>
										</div>
									</div>
								)}
							</div>
						) : (
							<EmptyState message="No meeting points or destinations added." />
						)}
					</Section>

					<Separator />

					{/* Advanced Pricing Section */}
					<Section icon={<DollarSign className="h-4 w-4" />} title="Pricing">
						{trip.prices.length > 0 ? (
							<div className="space-y-2">
								{priceRange && (
									<div className="flex items-center justify-between rounded-md border border-border/50 bg-muted/40 p-2">
										<span className="text-muted-foreground text-xs">
											Price Range
										</span>
										<span className="font-mono font-semibold text-foreground text-xs">
											{formatPrice(priceRange.min.toString())} –{" "}
											{formatPrice(priceRange.max.toString())}
										</span>
									</div>
								)}
								<div className="overflow-hidden rounded-xl border border-border">
									{trip.prices.map((p, i) => (
										<div
											key={p.id}
											className={`flex items-center justify-between px-3 py-2.5 text-sm ${
												i !== trip.prices.length - 1
													? "border-border border-b"
													: ""
											}`}
										>
											<div className="min-w-0 flex-1">
												<span className="max-w-[60%] truncate font-medium text-muted-foreground">
													{`${p.name} ${formatAgeRange(
														(
															p as typeof p & {
																minAge?: number | null;
																maxAge?: number | null;
															}
														).minAge,
														(
															p as typeof p & {
																minAge?: number | null;
																maxAge?: number | null;
															}
														).maxAge,
													)}`.trim()}
												</span>
											</div>
											<span className="ml-4 shrink-0 font-semibold text-foreground tabular-nums">
												{formatPrice(p.price)}
											</span>
										</div>
									))}
								</div>
								<div className="flex items-center justify-between px-1 text-[10px] text-muted-foreground">
									<span>Currency: DZD</span>
									<span>
										{trip.prices.length} price tier
										{trip.prices.length !== 1 ? "s" : ""}
									</span>
								</div>
							</div>
						) : (
							<EmptyState message="No pricing tiers configured." />
						)}
					</Section>

					<Separator />

					{/* Add-ons Section */}
					<Section icon={<Plus className="h-4 w-4" />} title="Optional Add-ons">
						{trip.addons && trip.addons.length > 0 ? (
							<div className="space-y-2">
								<div className="overflow-hidden rounded-xl border border-border">
									{trip.addons.map((a, i) => (
										<div
											key={a.id}
											className={`flex items-center justify-between px-3 py-2.5 text-sm ${
												i !== trip.addons.length - 1
													? "border-border border-b"
													: ""
											}`}
										>
											<div className="min-w-0 flex-1">
												<span className="block truncate font-medium text-muted-foreground">
													{a.label}
												</span>
											</div>
											<span className="ml-4 shrink-0 font-semibold text-foreground tabular-nums">
												+{formatPrice(a.price)}
											</span>
										</div>
									))}
								</div>
							</div>
						) : (
							<EmptyState message="No optional add-ons available." />
						)}
					</Section>

					<Separator />

					{/* Media Gallery Section */}
					<Section
						icon={<ImageLucide className="h-4 w-4" />}
						title="Media Assets"
					>
						{trip.medias.length > 0 ? (
							<div className="space-y-2">
								<div className="grid grid-cols-4 gap-1.5">
									{trip.medias
										.toSorted((a, b) => a.order - b.order)
										.map((media) => (
											<div
												key={media.id}
												className="group relative aspect-square overflow-hidden rounded-md border border-border bg-muted"
											>
												{media.url ? (
													<img
														src={media.url}
														alt={media.alt ?? "Trip media"}
														className="h-full w-full object-cover"
													/>
												) : (
													<div className="flex h-full w-full items-center justify-center">
														<ImageIcon className="h-4 w-4 text-muted-foreground/40" />
													</div>
												)}
												<div className="absolute inset-0 flex flex-col items-center justify-center gap-0.5 bg-black/60 opacity-0 transition-opacity group-hover:opacity-100">
													<span className="font-mono text-[9px] text-white">
														#{media.order}
													</span>
													<span className="text-[8px] text-white/70 uppercase">
														{media.type}
													</span>
												</div>
												{media.order === 0 && (
													<div className="absolute top-0.5 left-0.5">
														<Badge
															variant="secondary"
															className="h-4 border-0 bg-black/70 px-1 text-[8px] text-white"
														>
															Cover
														</Badge>
													</div>
												)}
											</div>
										))}
								</div>
								<div className="flex flex-wrap gap-x-4 gap-y-1 px-1 text-[10px] text-muted-foreground">
									<span className="flex items-center gap-1">
										<Hash className="h-3 w-3" />
										{trip.medias.length} total
									</span>
									<span className="flex items-center gap-1">
										<ImageIcon className="h-3 w-3" />
										{trip.medias.filter((m) => m.type === "IMAGE").length}{" "}
										images
									</span>
								</div>
							</div>
						) : (
							<EmptyState message="No media assets uploaded." />
						)}
					</Section>
				</SheetPanel>

				{/* Footer actions — responsive icon-only on mobile */}
				<SheetFooter className="px-4 py-3 sm:px-6 sm:py-4">
					<div className="flex w-full flex-wrap items-center gap-2 *:flex-b-50 *:grow">
						<DeleteTripDialog
							tripId={trip.id}
							tripTitle={trip.title}
							onDelete={onDelete ?? (() => {})}
							isDeleting={isDeleting}
						/>

						<SheetClose
							render={
								<Button
									onClick={handleEdit}
									variant="outline"
									title="Edit trip"
								/>
							}
						>
							<Pencil className="mr-2 h-3 w-3" />
							Edit
						</SheetClose>

						<Button
							onClick={handleViewReservations}
							variant="outline"
							title="View reservations"
						>
							<CalendarCheck className="mr-2 h-3 w-3" />
							View reservations
						</Button>

						{isPublished && (
							<Button onClick={handlePreview} title="Preview">
								<ExternalLink className="h-3 w-3" />
								Visit
							</Button>
						)}
					</div>
				</SheetFooter>
			</SheetPopup>
		</Sheet>
	);
};

// ── Small helpers ──────────────────────────────────────────────────────────────

const EmptyState = ({ message }: { message: string }) => (
	<div className="flex items-center justify-center rounded-xl border border-border/70 border-dashed bg-muted/20 px-4 py-3 text-center">
		<p className="text-muted-foreground/70 text-xs">{message}</p>
	</div>
);

const Section = ({
	icon,
	title,
	children,
}: {
	icon: React.ReactNode;
	title: string;
	children: React.ReactNode;
}) => (
	<div className="space-y-2.5">
		<h4 className="flex items-center gap-1.5 font-semibold text-muted-foreground text-xs uppercase tracking-wider">
			{icon}
			{title}
		</h4>
		{children}
	</div>
);

// ── Departure overview ─────────────────────────────────────────────────────────

const PublishedOverview = ({ trip }: { trip: TripSummaryWithCalendar }) => {
	// Flatten every calendar row into a single list: each overview row has
	// exactly one of activeCalendar/nextCalendar set (it's calendar-scoped,
	// not trip-scoped), so pick whichever is present per row.
	const calendars: { calendar: TripCalendarView; active: boolean }[] =
		trip.overviews
			.map((overview) => {
				if (overview.activeCalendar) {
					return { calendar: overview.activeCalendar, active: true };
				}
				if (overview.nextCalendar) {
					return { calendar: overview.nextCalendar, active: false };
				}
				return null;
			})
			.filter(
				(entry): entry is { calendar: TripCalendarView; active: boolean } =>
					Boolean(entry),
			)
			.sort((a, b) => {
				// Running departures first, then soonest upcoming.
				if (a.active && !b.active) return -1;
				if (b.active && !a.active) return 1;
				return (
					new Date(a.calendar.startsAt).getTime() -
					new Date(b.calendar.startsAt).getTime()
				);
			});

	if (calendars.length === 0) {
		return (
			<div className="flex flex-col items-center justify-center gap-1 rounded-xl border border-border/70 border-dashed bg-muted/20 px-4 py-6 text-center">
				<p className="font-semibold text-sm">No upcoming dates</p>
				<p className="text-muted-foreground text-xs">
					Add departure dates to start collecting bookings.
				</p>
			</div>
		);
	}

	return (
		<Section icon={<CalendarDays className="h-4 w-4" />} title="Departures">
			<div className="space-y-2">
				{calendars.map(({ calendar, active }) => {
					const status = calendarStatus(active, calendar);
					return (
						<div
							key={calendar.calendarId}
							className="rounded-xl border bg-card p-3"
						>
							<div className="mb-2.5 flex items-center justify-between">
								<span className="text-muted-foreground text-xs">
									{active
										? activeLabel(calendar.endsAt)
										: upcomingLabel(calendar.startsAt)}
								</span>
								<Badge variant={CALENDAR_STATUS_STYLES[status].badge} size="sm">
									{CALENDAR_STATUS_STYLES[status].label}
								</Badge>
							</div>
							<TripCalendarBody calendar={calendar} />
						</div>
					);
				})}
			</div>
		</Section>
	);
};

interface ReadinessItem {
	label: string;
	ready: boolean;
	detail?: string;
}

export const ReadinessChecklist = ({ trip }: { trip: TripSummary }) => {
	const coverImage = trip.medias.some((m) => m.url);
	const hasDestinations = trip.locations.DESTINATION.length > 0;
	const hasPricing = trip.prices.length > 0;
	const hasDates = trip.calendars.length > 0;

	const items: ReadinessItem[] = [
		{
			label: "Cover image",
			ready: coverImage,
			detail: coverImage ? undefined : "Add a photo to attract travelers.",
		},
		{
			label: "Destinations",
			ready: hasDestinations,
			detail: hasDestinations
				? undefined
				: "Add a meeting point or destination.",
		},
		{
			label: "Pricing",
			ready: hasPricing,
			detail: hasPricing ? undefined : "Set at least one price tier.",
		},
		{
			label: "Departure dates",
			ready: hasDates,
			detail: hasDates ? undefined : "Add dates travelers can book.",
		},
	];

	const readyCount = items.filter((i) => i.ready).length;
	const allReady = readyCount === items.length;

	return (
		<div className="space-y-3">
			<div className="rounded-xl border bg-card p-4">
				<div className="mb-1 flex items-center justify-between">
					<p className="font-semibold text-sm">Publish readiness</p>
					<Badge variant={allReady ? "success" : "warning"} size="sm">
						{allReady ? <Check className="h-3 w-3" /> : null}
						{readyCount}/{items.length}
					</Badge>
				</div>
				<p className="text-muted-foreground text-xs">
					{allReady
						? "Everything's in place — you're ready to publish."
						: "Finish the essentials below before going live."}
				</p>

				<div className="mt-3 space-y-0">
					{items.map((item) => (
						<div
							key={item.label}
							className="flex items-start gap-2.5 border-border/60 border-b py-2 last:border-0"
						>
							<span
								className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full ${
									item.ready
										? "bg-success/15 text-success"
										: "bg-muted text-muted-foreground"
								}`}
							>
								{item.ready ? (
									<Check className="h-3 w-3" />
								) : (
									<Clock className="h-3 w-3" />
								)}
							</span>
							<div className="min-w-0">
								<p className="font-medium text-xs">{item.label}</p>
								{item.detail && (
									<p className="text-[11px] text-muted-foreground">
										{item.detail}
									</p>
								)}
							</div>
						</div>
					))}
				</div>

				{!allReady && (
					<p className="mt-3 flex items-center gap-1.5 text-muted-foreground text-xs">
						<Archive className="h-3.5 w-3.5" />
						Use the Edit button below to fill in the gaps.
					</p>
				)}
			</div>
		</div>
	);
};
