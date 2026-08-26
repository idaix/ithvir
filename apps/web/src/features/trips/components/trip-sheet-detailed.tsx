import { useNavigate } from "@tanstack/react-router";
import type { VariantProps } from "class-variance-authority";
import {
	Activity,
	CalendarDays,
	Check,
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
	SheetDescription,
	SheetFooter,
	SheetHeader,
	SheetPanel,
	SheetPopup,
	SheetTitle,
} from "@/components/ui/sheet";
import type { TripSummary } from "../type";
import { DeleteTripDialog } from "./delete-trip-dialog";
import { LocationCard } from "./location-card";

interface TripDetailSheetProps {
	trip: TripSummary | null;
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

export const calculateTripTotal = (
	basePrice: string | number,
	selectedAddons: { price: string | number }[] = [],
) => {
	const base =
		typeof basePrice === "string" ? Number.parseFloat(basePrice) : basePrice;
	const addonsTotal = selectedAddons.reduce((acc, addon) => {
		const p =
			typeof addon.price === "string"
				? Number.parseFloat(addon.price)
				: addon.price;
		return acc + (Number.isNaN(p) ? 0 : p);
	}, 0);
	return (Number.isNaN(base) ? 0 : base) + addonsTotal;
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
		trip.medias
			.slice()
			.sort((a, b) => a.order - b.order)
			.find((m) => m.url)?.url ?? null;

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

				{/* Header — meta row */}
				<SheetHeader className="px-6 pt-4 pb-2">
					<SheetDescription
						render={
							<div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs">
								{trip.numberOfDays > 0 && (
									<span className="flex items-center gap-1.5 text-muted-foreground">
										<CalendarDays className="h-3.5 w-3.5" />
										{trip.numberOfDays} day{trip.numberOfDays !== 1 ? "s" : ""}
									</span>
								)}

								<span className="flex items-center gap-1.5 text-muted-foreground">
									<MapPin className="h-3.5 w-3.5" />
									{trip.locations?.DESTINATION.length ?? 0} destination
									{trip.locations?.DESTINATION.length !== 1 ? "s" : ""}
								</span>
							</div>
						}
					/>
				</SheetHeader>

				{/* Scrollable body */}
				<SheetPanel className="space-y-5 px-6 pb-6">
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
										.slice()
										.sort((a, b) => a.order - b.order)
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
