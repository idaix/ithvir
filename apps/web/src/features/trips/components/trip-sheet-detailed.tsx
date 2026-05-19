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
  AlertDialogClose,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import type { TripSummary } from "../type";
import { LocationCard } from "./location-card";
import {
  CalendarDays,
  MapPin,
  ImageIcon,
  Tag,
  ExternalLink,
  Pencil,
  Trash2,
  Layers,
  DollarSign,
  Navigation,
  Hash,
  Globe,
  Image as ImageLucide,
  FileText,
  Database,
  AlertTriangle,
  Copy,
  Check,
  MapPinned,
  Activity,
  Eye,
  Flag,
  Pin,
  Plus,
} from "lucide-react";
import { useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { CollapsibleDescription } from "@/components/collapsible-description";

interface TripDetailSheetProps {
  trip: TripSummary | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onDelete?: (id: string) => void;
  isDeleting?: boolean;
}

const statusConfig: Record<
  TripSummary["status"],
  { label: string; className: string; icon: React.ReactNode }
> = {
  DRAFT: {
    label: "Draft",
    className: "bg-zinc-800 text-zinc-300 border-zinc-700",
    icon: <FileText className="h-3 w-3" />,
  },
  PUBLISHED: {
    label: "Published",
    className: "bg-emerald-950 text-emerald-400 border-emerald-800",
    icon: <Globe className="h-3 w-3" />,
  },
  IN_PROGRESS: {
    label: "In Progress",
    className: "bg-amber-950 text-amber-400 border-amber-800",
    icon: <Activity className="h-3 w-3" />,
  },
  COMPLETED: {
    label: "Completed",
    className: "bg-emerald-950 text-emerald-400 border-emerald-800",
    icon: <Check className="h-3 w-3" />,
  },
  ARCHIVED: {
    label: "Archived",
    className: "bg-zinc-800 text-zinc-300 border-zinc-700",
    icon: <Flag className="h-3 w-3" />,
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

const formatDecimal = (val: string | number) => {
  const num = typeof val === "string" ? parseFloat(val) : val;
  return isNaN(num) ? val : num.toFixed(6);
};

export const calculateTripTotal = (
  basePrice: string | number,
  selectedAddons: { price: string | number }[] = [],
) => {
  const base =
    typeof basePrice === "string" ? parseFloat(basePrice) : basePrice;
  const addonsTotal = selectedAddons.reduce((acc, addon) => {
    const p =
      typeof addon.price === "string" ? parseFloat(addon.price) : addon.price;
    return acc + (isNaN(p) ? 0 : p);
  }, 0);
  return (isNaN(base) ? 0 : base) + addonsTotal;
};

export const TripDetailSheet = ({
  trip,
  open,
  onOpenChange,
  onDelete,
  isDeleting,
}: TripDetailSheetProps) => {
  const navigate = useNavigate();
  const [copiedField, setCopiedField] = useState<string | null>(null);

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

  const allLocations = trip.locations?.DESTINATION.map((loc) => ({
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
    window.open(`/trips/${trip.slug}`, "_blank", "noopener,noreferrer");
  };

  const handleDelete = () => {
    onDelete?.(trip.id);
  };

  const copyToClipboard = (text: string, field: string) => {
    navigator.clipboard.writeText(text);
    setCopiedField(field);
    setTimeout(() => setCopiedField(null), 2000);
  };

  const totalMediaSize = trip.medias.length; // Placeholder if size not available
  const priceRange =
    trip.prices.length > 0
      ? {
          min: Math.min(...trip.prices.map((p) => parseFloat(p.price))),
          max: Math.max(...trip.prices.map((p) => parseFloat(p.price))),
        }
      : null;

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetPopup
        side="right"
        variant="inset"
        className="sm:max-w-xl overflow-hidden"
      >
        {/* Cover image */}
        <div className="relative h-52 shrink-0 bg-muted overflow-hidden">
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
          <div className="absolute bottom-4 left-4 right-4">
            <div className="flex items-center gap-2 mb-2">
              <Badge className={`border ${status.className} gap-1`}>
                {status.icon}
                {status.label}
              </Badge>
              {isPublished && (
                <Badge
                  variant="outline"
                  className="bg-black/50 text-white border-white/20 gap-1"
                >
                  <Eye className="h-3 w-3" />
                  Live
                </Badge>
              )}
            </div>
            <SheetTitle className="text-white text-xl font-bold leading-snug line-clamp-2">
              {trip.title}
            </SheetTitle>
            <div className="flex items-center gap-2 mt-1.5 text-white/70 text-xs">
              <span className="font-mono">/{trip.slug}</span>
              <span>•</span>
              <span className="font-mono">{trip.id.slice(0, 8)}…</span>
            </div>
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
                  <Layers className="h-3.5 w-3.5" />
                  {trip.pricingMode}
                </span>
                <span className="flex items-center gap-1.5 text-muted-foreground">
                  <ImageIcon className="h-3.5 w-3.5" />
                  {trip.medias.length} file{trip.medias.length !== 1 ? "s" : ""}
                </span>
                <span className="flex items-center gap-1.5 text-muted-foreground">
                  <MapPin className="h-3.5 w-3.5" />
                  {trip.locations?.DESTINATION.length ?? 0} location
                  {trip.locations?.DESTINATION.length !== 1 ? "s" : ""}
                </span>
              </div>
            }
          ></SheetDescription>
        </SheetHeader>

        {/* Scrollable body */}
        <SheetPanel className="space-y-5 px-6 pb-6">
          {/* Quick Actions Bar */}
          <div className="flex items-center gap-2 p-3 rounded-lg bg-muted/50 border border-border/50">
            <Button
              variant="ghost"
              size="sm"
              className="gap-1.5 h-8 text-xs"
              onClick={() => copyToClipboard(trip.id, "id")}
            >
              {copiedField === "id" ? (
                <Check className="h-3.5 w-3.5 text-emerald-500" />
              ) : (
                <Copy className="h-3.5 w-3.5" />
              )}
              Copy ID
            </Button>
            <Button
              variant="ghost"
              size="sm"
              className="gap-1.5 h-8 text-xs"
              onClick={() => copyToClipboard(trip.slug, "slug")}
            >
              {copiedField === "slug" ? (
                <Check className="h-3.5 w-3.5 text-emerald-500" />
              ) : (
                <Copy className="h-3.5 w-3.5" />
              )}
              Copy Slug
            </Button>
            <div className="flex-1" />
            {isPublished && (
              <Button
                variant="ghost"
                size="sm"
                className="gap-1.5 h-8 text-xs"
                onClick={handlePreview}
              >
                <ExternalLink className="h-3.5 w-3.5" />
                Open
              </Button>
            )}
          </div>

          {trip.description && (
            <Section icon={<Tag className="h-4 w-4" />} title="Description">
              <CollapsibleDescription description={trip.description} />
            </Section>
          )}

          {/* display trip included and excluded, both in a one section */}
          {trip.included || trip.excluded ? (
            <Section
              icon={<Tag className="h-4 w-4" />}
              title="Inclusions & Exclusions"
            >
              {trip.included && (
                <div>
                  <p className="text-xs font-semibold">Included</p>
                  <p className="whitespace-pre-line text-xs text-muted-foreground">
                    {trip.included}
                  </p>
                </div>
              )}
              {trip.excluded && (
                <div>
                  <p className="text-xs font-semibold">Excluded</p>
                  <p className="whitespace-pre-line text-xs text-muted-foreground">
                    {trip.excluded}
                  </p>
                </div>
              )}
            </Section>
          ) : null}

          <Separator />

          {/* Advanced Locations Section */}
          {(departures?.length > 0 ||
            destinations?.length > 0 ||
            allLocations?.length > 0) && (
            <Section icon={<MapPin className="h-4 w-4" />} title="Locations">
              <div className="space-y-3">
                {/* Meeting Points */}
                {trip.locations.MEETING_POINT?.length > 0 && (
                  <div className="space-y-1.5">
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                      <Navigation className="h-3 w-3" />
                      Meeting Points ({trip.locations.MEETING_POINT.length})
                    </p>

                    <div className="rounded-xl border bg-card">
                      <div className="divide-y divide-border px-4">
                        {trip.locations.MEETING_POINT.map((loc, i) => (
                          <LocationCard
                            key={i}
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
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                      <Flag className="h-3 w-3" />
                      Destinations ({trip.locations.DESTINATION.length})
                    </p>

                    <div className="rounded-xl border bg-card">
                      <div className="divide-y divide-border px-4">
                        {trip.locations.DESTINATION.map((loc, i) => (
                          <LocationCard
                            key={i}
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
            </Section>
          )}

          <Separator />

          {/* Advanced Pricing Section */}
          {trip.prices.length > 0 && (
            <Section icon={<DollarSign className="h-4 w-4" />} title="Pricing">
              <div className="space-y-2">
                {priceRange && (
                  <div className="flex items-center justify-between p-2 rounded-md bg-muted/40 border border-border/50">
                    <span className="text-xs text-muted-foreground">
                      Price Range
                    </span>
                    <span className="text-xs font-mono font-semibold text-foreground">
                      {formatPrice(priceRange.min.toString())} –{" "}
                      {formatPrice(priceRange.max.toString())}
                    </span>
                  </div>
                )}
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
                      <div className="min-w-0 flex-1">
                        <span className="text-muted-foreground font-medium truncate block">
                          {p.name}
                        </span>
                      </div>
                      <span className="font-semibold text-foreground tabular-nums shrink-0 ml-4">
                        {formatPrice(p.price)}
                      </span>
                    </div>
                  ))}
                </div>
                <div className="flex items-center justify-between text-[10px] text-muted-foreground px-1">
                  <span>Currency: DZD</span>
                  <span>
                    {trip.prices.length} price tier
                    {trip.prices.length !== 1 ? "s" : ""}
                  </span>
                </div>
              </div>
            </Section>
          )}

          {/* Add-ons Section */}
          {trip.addons && trip.addons.length > 0 && (
            <>
              <Separator />
              <Section
                icon={<Plus className="h-4 w-4" />}
                title="Optional Add-ons"
              >
                <div className="space-y-2">
                  <div className="rounded-xl border border-border overflow-hidden">
                    {trip.addons.map((a, i) => (
                      <div
                        key={a.id}
                        className={`flex items-center justify-between px-3 py-2.5 text-sm ${
                          i !== trip.addons.length - 1
                            ? "border-b border-border"
                            : ""
                        }`}
                      >
                        <div className="min-w-0 flex-1">
                          <span className="text-muted-foreground font-medium truncate block">
                            {a.label}
                          </span>
                        </div>
                        <span className="font-semibold text-foreground tabular-nums shrink-0 ml-4">
                          +{formatPrice(a.price)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </Section>
            </>
          )}

          <Separator />

          {/* Media Gallery Section */}
          {trip.medias.length > 0 && (
            <Section
              icon={<ImageLucide className="h-4 w-4" />}
              title="Media Assets"
            >
              <div className="space-y-2">
                <div className="grid grid-cols-4 gap-1.5">
                  {trip.medias
                    .slice()
                    .sort((a, b) => a.order - b.order)
                    .map((media) => (
                      <div
                        key={media.id}
                        className="relative aspect-square rounded-md overflow-hidden border border-border bg-muted group"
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
                        <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center gap-0.5">
                          <span className="text-[9px] text-white font-mono">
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
                              className="text-[8px] h-4 px-1 bg-black/70 text-white border-0"
                            >
                              Cover
                            </Badge>
                          </div>
                        )}
                      </div>
                    ))}
                </div>
                <div className="flex flex-wrap gap-x-4 gap-y-1 text-[10px] text-muted-foreground px-1">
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
            </Section>
          )}

          <Separator />

          {/* Technical Timeline / Metadata */}
          <Section
            icon={<Database className="h-4 w-4" />}
            title="System Metadata"
          >
            <div className="space-y-1.5">
              <MetaRow
                label="Trip ID"
                value={
                  <div className="flex items-center gap-1.5">
                    <span className="font-mono text-xs text-muted-foreground/70 truncate max-w-45">
                      {trip.id}
                    </span>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-5 w-5 shrink-0"
                      onClick={() => copyToClipboard(trip.id, "trip-id")}
                    >
                      {copiedField === "trip-id" ? (
                        <Check className="h-3 w-3 text-emerald-500" />
                      ) : (
                        <Copy className="h-3 w-3 text-muted-foreground" />
                      )}
                    </Button>
                  </div>
                }
              />
              <MetaRow
                label="Slug"
                value={
                  <div className="flex items-center gap-1.5 ">
                    <span className="font-mono text-xs truncate max-w-45">
                      /{trip.slug}
                    </span>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-5 w-5 shrink-0"
                      onClick={() => copyToClipboard(trip.slug, "trip-slug")}
                    >
                      {copiedField === "trip-slug" ? (
                        <Check className="h-3 w-3 text-emerald-500" />
                      ) : (
                        <Copy className="h-3 w-3 text-muted-foreground" />
                      )}
                    </Button>
                  </div>
                }
              />
              <MetaRow
                label="Status"
                value={
                  <Badge
                    variant="outline"
                    className={`text-[10px] h-5 ${status.className}`}
                  >
                    {status.icon}
                    {trip.status}
                  </Badge>
                }
              />
              <MetaRow label="Pricing Mode" value={trip.pricingMode} />
              <MetaRow
                label="Duration"
                value={`${trip.numberOfDays} day${trip.numberOfDays !== 1 ? "s" : ""}`}
              />
              <MetaRow label="Created" value={formatDate(trip.createdAt)} />
              <MetaRow label="Updated" value={formatDate(trip.updatedAt)} />
              <MetaRow
                label="Provider"
                value={
                  <span className="font-mono text-[11px] text-muted-foreground/70">
                    {trip.organization.name}
                  </span>
                }
              />
            </div>
          </Section>
        </SheetPanel>

        {/* Footer actions */}
        {/* <SheetFooter className="px-6 py-4">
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
                <AlertDialogTitle className="flex items-center gap-2">
                  <AlertTriangle className="h-5 w-5 text-destructive" />
                  Delete trip?
                </AlertDialogTitle>
                <AlertDialogDescription>
                  <span className="font-semibold text-foreground">
                    "{trip.title}"
                  </span>{" "}
                  will be permanently deleted. This action cannot be undone.
                  <div className="mt-3 p-2 rounded bg-muted font-mono text-xs">
                    ID: {trip.id}
                  </div>
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogClose>Cancel</AlertDialogClose>
                <Button variant="destructive" onClick={handleDelete}>
                  <Trash2 className="h-3.5 w-3.5 mr-1.5" />
                  Delete trip
                </Button>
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
        </SheetFooter> */}

        {/* Footer actions — responsive icon-only on mobile */}
        <SheetFooter className="px-4 sm:px-6 py-3 sm:py-4">
          <div className="flex items-center gap-2 w-full">
            <AlertDialog>
              <AlertDialogTrigger
                render={
                  <Button
                    variant="ghost"
                    size="icon"
                    className="shrink-0 text-destructive hover:text-destructive hover:bg-destructive/10 h-9 w-9"
                    disabled={isDeleting}
                    title="Delete trip"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                }
              />
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle className="flex items-center gap-2">
                    <AlertTriangle className="h-5 w-5 text-destructive" />
                    Delete trip?
                  </AlertDialogTitle>
                  <AlertDialogDescription>
                    <span className="font-semibold text-foreground">
                      "{trip.title}"
                    </span>{" "}
                    will be permanently deleted. This action cannot be undone.
                    <div className="mt-3 p-2 rounded bg-muted font-mono text-xs">
                      ID: {trip.id}
                    </div>
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogClose>Cancel</AlertDialogClose>
                  <Button variant="destructive" onClick={handleDelete}>
                    <Trash2 className="h-3.5 w-3.5 mr-1.5" />
                    Delete trip
                  </Button>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>

            <div className="flex-1" />

            {isPublished && (
              <Button
                variant="outline"
                size="icon"
                className="h-9 w-9"
                onClick={handlePreview}
                title="Preview"
              >
                <ExternalLink className="h-4 w-4" />
              </Button>
            )}

            <SheetClose
              render={
                <Button
                  size="icon"
                  className="h-9 w-9"
                  onClick={handleEdit}
                  title="Edit trip"
                />
              }
            >
              <Pencil className="h-4 w-4" />
            </SheetClose>
          </div>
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
  <div className="flex items-center justify-between gap-4 py-0.5">
    <span className="text-xs text-muted-foreground shrink-0 flex items-center gap-1.5">
      {label}
    </span>
    <span className="text-xs text-foreground font-medium text-right">
      {value}
    </span>
  </div>
);
