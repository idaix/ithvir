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
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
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
import type { TripSummary } from "../type";
import {
  CalendarDays,
  MapPin,
  Building2,
  ImageIcon,
  Tag,
  ExternalLink,
  Pencil,
  Trash2,
  Clock,
  Layers,
  DollarSign,
  Navigation,
} from "lucide-react";
import { useNavigate } from "@tanstack/react-router";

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
  const num = parseFloat(price);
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
        className="sm:max-w-lg overflow-hidden"
      >
        {/* Cover image */}
        <div className="relative h-48 shrink-0 bg-muted overflow-hidden">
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
          <div className="absolute bottom-4 left-4 right-4">
            <Badge className={`border ${status.className}`}>
              {status.label}
            </Badge>
            <SheetTitle className="text-white text-lg font-bold leading-snug line-clamp-2 mt-1">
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
          ></SheetDescription>
        </SheetHeader>

        {/* Scrollable body */}
        <SheetPanel className="space-y-5">
          {trip.description && (
            <Section icon={<Tag className="h-4 w-4" />} title="Description">
              <p className="text-sm text-muted-foreground leading-relaxed">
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
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground mb-1.5 flex items-center gap-1">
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
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground mb-1.5 flex items-center gap-1">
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
              <div className="rounded-xl border border-border overflow-hidden">
                {trip.prices.map((p, i) => (
                  <div
                    key={p.id}
                    className={`flex items-center justify-between px-3 py-2.5 text-sm ${
                      i !== trip.prices.length - 1
                        ? "border-b border-border"
                        : ""
                    }`}
                  >
                    <span className="text-muted-foreground font-medium truncate max-w-[60%]">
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
                  className="h-7 w-7 rounded-full object-cover border border-border"
                />
              ) : (
                <div className="h-7 w-7 rounded-full bg-muted flex items-center justify-center">
                  <Building2 className="h-3.5 w-3.5 text-muted-foreground" />
                </div>
              )}
              <div>
                <p className="text-sm font-medium text-foreground leading-none">
                  {trip.organization.name}
                </p>
                <p className="text-[11px] text-muted-foreground font-mono mt-0.5">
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
                  <span className="font-mono text-xs text-muted-foreground/70 truncate max-w-45">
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
                  className="shrink-0 text-destructive hover:text-destructive hover:bg-destructive/10"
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
    <h4 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
      {icon}
      {title}
    </h4>
    {children}
  </div>
);

const Chip = ({ children }: { children: React.ReactNode }) => (
  <span className="inline-flex items-center rounded-lg bg-muted px-2.5 py-1 text-xs font-medium text-foreground">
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
    <span className="text-xs text-muted-foreground shrink-0">{label}</span>
    <span className="text-xs text-foreground font-medium text-right">
      {value}
    </span>
  </div>
);
