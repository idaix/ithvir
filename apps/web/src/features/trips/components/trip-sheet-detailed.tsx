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
import { Badge, type badgeVariants } from "@/components/ui/badge";
import type { TripSummary } from "../type";
import { LocationCard } from "./location-card";
import { type VariantProps } from "class-variance-authority";

import {
  CalendarDays,
  MapPin,
  ImageIcon,
  Tag,
  ExternalLink,
  Pencil,
  DollarSign,
  Navigation,
  Hash,
  Globe,
  Image as ImageLucide,
  FileText,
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
import { DeleteTripDialog } from "./delete-trip-dialog";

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
  const num = parseFloat(price);
  if (isNaN(num)) return price;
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
    navigate({
      to: "/$providerId/$productId",
      params: { productId: trip.slug, providerId: trip.organization.slug },
    });
  };

  const priceRange =
    trip.prices.length > 0
      ? {
          min: Math.min(...trip.prices.map((p) => parseFloat(p.price))),
          max: Math.max(...trip.prices.map((p) => parseFloat(p.price))),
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
        className="w-full sm:max-w-xl overflow-hidden"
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
            <SheetTitle className="text-white text-xl font-bold leading-snug line-clamp-2">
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
          ></SheetDescription>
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
                          {`${p.name} ${formatAgeRange((p as any).minAge, (p as any).maxAge)}`.trim()}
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
            ) : (
              <EmptyState message="No pricing tiers configured." />
            )}
          </Section>

          <Separator />

          {/* Add-ons Section */}
          <Section icon={<Plus className="h-4 w-4" />} title="Optional Add-ons">
            {trip.addons && trip.addons.length > 0 ? (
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
            ) : (
              <EmptyState message="No media assets uploaded." />
            )}
          </Section>
        </SheetPanel>

        {/* Footer actions — responsive icon-only on mobile */}
        <SheetFooter className="px-4 sm:px-6 py-3 sm:py-4">
          <div className="flex items-center gap-2 w-full">
            <DeleteTripDialog
              tripId={trip.id}
              tripTitle={trip.title}
              onDelete={onDelete ?? (() => {})}
              isDeleting={isDeleting}
            />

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

const EmptyState = ({ message }: { message: string }) => (
  <div className="flex items-center justify-center rounded-xl border border-dashed border-border/70 bg-muted/20 px-4 py-3 text-center">
    <p className="text-xs text-muted-foreground/70">{message}</p>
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
    <h4 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
      {icon}
      {title}
    </h4>
    {children}
  </div>
);
