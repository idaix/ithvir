import { useNavigate } from "@tanstack/react-router";
import {
	Building2,
	CalendarDays,
	Clock,
	DollarSign,
	ExternalLink,
	ImageIcon,
	Layers,
	MapPin,
	Navigation,
	Pencil,
	Tag,
	Trash2,
} from "lucide-react";
import {
	AlertDialog,
	AlertDialogCancel,
	AlertDialogContent,
	AlertDialogDescription,
	AlertDialogFooter,
	AlertDialogHeader,
	AlertDialogTitle,
	AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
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

interface TripDetailSheetProps {
	trip: TripSummary | null;
	open: boolean;
	onOpenChange: (open: boolean) => void;
	onDelete?: (id: string) => void;
	isDeleting?: boolean;
}

const statusConfig: Record<
	TripSummary["status"],
	{ label: string; className: string }
> = {
	DRAFT: {
		label: "Draft",
		className: "bg-zinc-800 text-zinc-300 border-zinc-700",
	},
	PUBLISHED: {
		label: "Published",
		className: "bg-emerald-950 text-emerald-400 border-emerald-800",
	},
	IN_PROGRESS: {
		label: "In Progress",
		className: "bg-amber-950 text-amber-400 border-amber-800",
	},
	COMPLETED: {
		label: "Completed",
		className: "bg-emerald-950 text-emerald-400 border-emerald-800",
	},
	ARCHIVED: {
		label: "Archived",
		className: "bg-zinc-800 text-zinc-300 border-zinc-700",
	},
};

const formatPrice = (price: string, currency = "DZD") => {
	const num = Number.parseFloat(price);
	if (isNaN(num)) return price;
	return num.toLocaleString("en-US", { style: "currency", currency });
};

const formatDate = (dateStr: string) =>
	new Date(dateStr).toLocaleDateString("en-GB", {
		day: "2-digit",
		month: "short",
		year: "numeric",
		hour: "2-digit",
		minute: "2-digit",
	});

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

	if (!trip) return null;

	const status = statusConfig[trip.status];
	const isPublished = trip.status === "PUBLISHED";

	const coverImage =
		trip.medias
			.slice()
			.sort((a, b) => a.order - b.order)
			.find((m) => m.url)?.url ?? null;

	const destinations = trip.locations.DESTINATION?.map((d) =>
		[d.location.city, d.location.country].filter(Boolean).join(", "),
	).filter(Boolean);

	const departures = trip.locations.MEETING_POINT?.map((d) =>
		[d.location.city, d.location.country].filter(Boolean).join(", "),
	).filter(Boolean);

	const handleEdit = () => {
		onOpenChange(false);
		navigate({
			to: "/dashboard/trips/create/$tripId",
			params: { tripId: trip.id },
		});
	};

	const handlePreview = () => {
		window.open(`/trips/${trip.slug}`, "_blank", "noopener,noreferrer");
	};

	const handleDelete = () => {
		onDelete?.(trip.id);
	};

	return (
		<Sheet open={open} onOpenChange={onOpenChange}>
			<SheetPopup
				side="right"
				variant="inset"
				className="overflow-hidden sm:max-w-lg"
			>
				{/* Cover image */}
				<div className="relative h-48 shrink-0 overflow-hidden bg-muted">
					{coverImage ? (
						<img
							src={coverImage}
							alt={trip.title}
							className="h-full w-full object-cover"
						/>
					) : (
						<div className="flex h-full w-full flex-col items-center justify-center gap-2 text-muted-foreground">
							<ImageIcon className="h-8 w-8 opacity-40" />
							<span className="text-xs">No cover image</span>
						</div>
					)}
					<div className="absolute inset-0 bg-linear-to-t from-black/70 via-black/20 to-transparent" />
					<div className="absolute right-4 bottom-4 left-4">
						<Badge className={`border ${status.className}`}>
							{status.label}
						</Badge>
						<SheetTitle className="mt-1 line-clamp-2 font-bold text-lg text-white leading-snug">
							{trip.title}
						</SheetTitle>
					</div>
				</div>

				{/* Header — meta row */}
				<SheetHeader>
					<SheetDescription
						render={
							<div className="flex flex-wrap items-center gap-x-4 gap-y-1">
								{trip.numberOfDays > 0 && (
									<span className="flex items-center gap-1">
										<CalendarDays className="h-3.5 w-3.5" />
										{trip.numberOfDays} day{trip.numberOfDays !== 1 ? "s" : ""}
									</span>
								)}
								<span className="flex items-center gap-1">
									<Layers className="h-3.5 w-3.5" />
									{trip.pricingMode}
								</span>
								<span className="flex items-center gap-1">
									<ImageIcon className="h-3.5 w-3.5" />
									{trip.medias.length} media file
									{trip.medias.length !== 1 ? "s" : ""}
								</span>
							</div>
						}
					/>
				</SheetHeader>

				{/* Scrollable body */}
				<SheetPanel className="space-y-5">
					{trip.description && (
						<Section icon={<Tag className="h-4 w-4" />} title="Description">
							<p className="text-muted-foreground text-sm leading-relaxed">
								{trip.description}
							</p>
						</Section>
					)}

					<Separator />

					{(departures?.length > 0 || destinations?.length > 0) && (
						<Section icon={<MapPin className="h-4 w-4" />} title="Locations">
							<div className="space-y-2.5">
								{departures?.length > 0 && (
									<div>
										<p className="mb-1.5 flex items-center gap-1 font-semibold text-[10px] text-muted-foreground uppercase tracking-wider">
											<Navigation className="h-3 w-3" />
											Departure
										</p>
										<div className="flex flex-wrap gap-1.5">
											{departures.map((dep, i) => (
												<Chip key={i}>{dep}</Chip>
											))}
										</div>
									</div>
								)}
								{destinations?.length > 0 && (
									<div>
										<p className="mb-1.5 flex items-center gap-1 font-semibold text-[10px] text-muted-foreground uppercase tracking-wider">
											<MapPin className="h-3 w-3" />
											Destinations
										</p>
										<div className="flex flex-wrap gap-1.5">
											{destinations.map((dest, i) => (
												<Chip key={i}>{dest}</Chip>
											))}
										</div>
									</div>
								)}
							</div>
						</Section>
					)}

					<Separator />

					{trip.prices.length > 0 && (
						<Section icon={<DollarSign className="h-4 w-4" />} title="Pricing">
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
										<span className="max-w-[60%] truncate font-medium text-muted-foreground">
											{`${p.name} ${formatAgeRange((p as any).minAge, (p as any).maxAge)}`.trim()}
										</span>
										<span className="font-semibold text-foreground tabular-nums">
											{formatPrice(p.price)}
										</span>
									</div>
								))}
							</div>
						</Section>
					)}

					<Separator />

					<Section
						icon={<Building2 className="h-4 w-4" />}
						title="Organization"
					>
						<div className="flex items-center gap-2.5">
							{trip.organization.logo ? (
								<img
									src={trip.organization.logo}
									alt={trip.organization.name}
									className="h-7 w-7 rounded-full border border-border object-cover"
								/>
							) : (
								<div className="flex h-7 w-7 items-center justify-center rounded-full bg-muted">
									<Building2 className="h-3.5 w-3.5 text-muted-foreground" />
								</div>
							)}
							<div>
								<p className="font-medium text-foreground text-sm leading-none">
									{trip.organization.name}
								</p>
								<p className="mt-0.5 font-mono text-[11px] text-muted-foreground">
									/{trip.organization.slug}
								</p>
							</div>
						</div>
					</Section>

					<Separator />

					<Section icon={<Clock className="h-4 w-4" />} title="Timeline">
						<div className="space-y-1.5">
							<MetaRow label="Created" value={formatDate(trip.createdAt)} />
							<MetaRow label="Updated" value={formatDate(trip.updatedAt)} />
							<MetaRow
								label="Slug"
								value={<span className="font-mono text-xs">{trip.slug}</span>}
							/>
							<MetaRow
								label="ID"
								value={
									<span className="max-w-45 truncate font-mono text-muted-foreground/70 text-xs">
										{trip.id}
									</span>
								}
							/>
						</div>
					</Section>
				</SheetPanel>

				{/* Footer actions */}
				<SheetFooter>
					<AlertDialog>
						<AlertDialogTrigger
							render={
								<Button
									variant="ghost"
									size="icon"
									className="shrink-0 text-destructive hover:bg-destructive/10 hover:text-destructive"
									disabled={isDeleting}
								>
									<Trash2 className="h-4 w-4" />
								</Button>
							}
						/>
						<AlertDialogContent>
							<AlertDialogHeader>
								<AlertDialogTitle>Delete trip?</AlertDialogTitle>
								<AlertDialogDescription>
									<span className="font-semibold text-foreground">
										"{trip.title}"
									</span>{" "}
									will be permanently deleted. This action cannot be undone.
								</AlertDialogDescription>
							</AlertDialogHeader>
							<AlertDialogFooter>
								<AlertDialogCancel>Cancel</AlertDialogCancel>
								<Button onClick={handleDelete}>Delete trip</Button>
							</AlertDialogFooter>
						</AlertDialogContent>
					</AlertDialog>

					<div className="flex-1" />

					{isPublished && (
						<Button
							variant="outline"
							size="sm"
							className="gap-1.5"
							onClick={handlePreview}
						>
							<ExternalLink className="h-3.5 w-3.5" />
							Preview
						</Button>
					)}

					<SheetClose
						render={
							<Button size="sm" className="gap-1.5" onClick={handleEdit} />
						}
					>
						<Pencil className="h-3.5 w-3.5" />
						Edit trip
					</SheetClose>
				</SheetFooter>
			</SheetPopup>
		</Sheet>
	);
};

// ── Small helpers ──────────────────────────────────────────────────────────────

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

const Chip = ({ children }: { children: React.ReactNode }) => (
	<span className="inline-flex items-center rounded-lg bg-muted px-2.5 py-1 font-medium text-foreground text-xs">
		{children}
	</span>
);

const MetaRow = ({
	label,
	value,
}: {
	label: string;
	value: React.ReactNode;
}) => (
	<div className="flex items-center justify-between gap-4">
		<span className="shrink-0 text-muted-foreground text-xs">{label}</span>
		<span className="text-right font-medium text-foreground text-xs">
			{value}
		</span>
	</div>
);
