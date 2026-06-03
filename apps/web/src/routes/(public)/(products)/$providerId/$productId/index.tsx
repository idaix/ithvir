import { useMediaQuery } from "@/hooks/use-media-query"; // from coss ui
import {
  Drawer,
  DrawerTrigger,
  DrawerPopup,
  DrawerHeader,
  DrawerTitle,
  DrawerDescription,
  DrawerPanel,
} from "@/components/ui/drawer";
import { queryClient, trpc } from "@/utils/trpc";
import { createFileRoute, notFound } from "@tanstack/react-router";
import {
  Calendar,
  Clock,
  MapPin,
  Image,
  Check,
  Users,
  ChevronDown,
  ChevronUp,
  Star,
  Shield,
  Heart,
  Share2,
  ArrowRight,
  Zap,
  TrendingUp,
  Award,
  CheckCircle2,
  XCircle,
} from "lucide-react";
import { format, differenceInDays } from "date-fns";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { useState, useMemo } from "react";

import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import BookingWizard from "@/features/booking/booking-wizard";
import ImageGallery from "@/components/gallery";
import { formatCurrency, pluralize } from "@/lib/utils";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

export const Route = createFileRoute(
  "/(public)/(products)/$providerId/$productId/",
)({
  loader: async ({ params: { providerId, productId } }) => {
    if (!providerId || !productId) throw notFound();

    const data = await queryClient.ensureQueryData(
      trpc.trip.getPublished.queryOptions({
        organizationSlug: providerId,
        tripSlug: productId,
      }),
    );

    if (!data) throw notFound();

    return { data };
  },
  component: RouteComponent,
  notFoundComponent: () => {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <div className="text-center space-y-3">
          <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center mx-auto">
            <MapPin className="w-8 h-8 text-muted-foreground/50" />
          </div>
          <h1 className="text-2xl font-bold text-foreground">Trip not found</h1>
          <p className="text-muted-foreground max-w-sm mx-auto">
            The trip you are looking for does not exist or has been removed.
          </p>
        </div>
      </div>
    );
  },
});

function RouteComponent() {
  const { data } = Route.useLoaderData();
  const [isBookingOpen, setIsBookingOpen] = useState(false);
  const [selectedCalendarId, setSelectedCalendarId] = useState("");
  const [expandedDays, setExpandedDays] = useState<Set<string>>(new Set());
  const [isSaved, setIsSaved] = useState(false);

  // All images from schema
  const allImages = useMemo(() => {
    const images = data.medias?.filter((m) => m.type === "IMAGE") || [];
    return images.sort((a, b) => a.order - b.order);
  }, [data.medias]);

  // Pricing
  const startingPrice = data.prices?.length
    ? Math.min(...data.prices.map((p) => Number(p.price)))
    : null;
  const maxPrice = data.prices?.length
    ? Math.max(...data.prices.map((p) => Number(p.price)))
    : null;

  // Locations: primary destinations (not meeting/drop-off points)
  const destinationLocations =
    data.locations?.filter((l) => l.type === "DESTINATION") || [];
  const meetingPoint = data.locations?.find((l) => l.type === "MEETING_POINT");

  // Next available calendar
  const nextAvailableCalendar = data.calendars?.find(
    (cal) => cal.availablePlaces > 0 && cal.status === "ACTIVE",
  );

  const toggleDay = (dayId: string) => {
    setExpandedDays((prev) => {
      const next = new Set(prev);
      if (next.has(dayId)) next.delete(dayId);
      else next.add(dayId);
      return next;
    });
  };

  const expandAllDays = () => {
    const allIds = new Set(data.programs?.map((p) => p.id) || []);
    setExpandedDays(allIds);
  };

  const collapseAllDays = () => setExpandedDays(new Set());

  const handleBookNow = (calendarId: string) => {
    setSelectedCalendarId(calendarId);
    setIsBookingOpen(true);
  };

  // Parse included/excluded from schema (newline separated strings)
  const includedItems = data.included
    ? data.included.split("\n").filter((s) => s.trim())
    : [];
  const excludedItems = data.excluded
    ? data.excluded.split("\n").filter((s) => s.trim())
    : [];

  const isDesktop = useMediaQuery("(min-width: 768px)");

  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* Mobile Sticky Top Bar (shows on scroll) - simplified, use IntersectionObserver in prod */}
      <div className="sticky top-0 z-40 bg-background/95 backdrop-blur-md border-b border-border/60 lg:hidden">
        <div className="flex items-center justify-between px-4 h-14">
          <h2 className="font-semibold text-foreground text-sm truncate max-w-[60%]">
            {data.title}
          </h2>
          {startingPrice !== null && (
            <Button
              size="sm"
              className="rounded-lg bg-primary text-primary-foreground hover:bg-primary/90 h-9 px-4 text-sm font-semibold"
              onClick={() =>
                nextAvailableCalendar && handleBookNow(nextAvailableCalendar.id)
              }
              disabled={!nextAvailableCalendar}
            >
              {formatCurrency({
                amount: startingPrice,
                locale: "fr-DZ",
                currency: "DZD",
              })}
            </Button>
          )}
        </div>
      </div>

      {/* Desktop Sticky Top Bar */}
      <div className="sticky top-0 z-40 bg-background/95 backdrop-blur-md border-b border-border/60 hidden lg:block">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-4 overflow-hidden">
            <h2 className="font-semibold text-foreground truncate max-w-md">
              {data.title}
            </h2>
            <div className="flex items-center gap-1 text-sm text-muted-foreground">
              <Star className="w-4 h-4 fill-primary text-primary" />
              <span className="font-medium text-foreground">4.8</span>
              <span>· 124 reviews</span>
            </div>
          </div>
          <div className="flex items-center gap-3">
            {startingPrice !== null && (
              <div className="text-right">
                <span className="text-sm text-muted-foreground">From</span>
                <span className="font-bold text-foreground ml-1">
                  {formatCurrency({
                    amount: startingPrice,
                    locale: "fr-DZ",
                    currency: "DZD",
                  })}
                </span>
              </div>
            )}
            <Button
              size="sm"
              className="rounded-lg bg-primary text-primary-foreground hover:bg-primary/90"
              onClick={() =>
                nextAvailableCalendar && handleBookNow(nextAvailableCalendar.id)
              }
              disabled={!nextAvailableCalendar}
            >
              Book Now
            </Button>
          </div>
        </div>
      </div>

      {/* Image Gallery - Mobile First */}
      <section className=" px-4 overflow-x-hidden relative w-full lg:max-w-6xl lg:mx-auto lg:px-6 lg:pt-8">
        <ImageGallery
          title={data.title}
          images={allImages.map((img) => ({
            id: img.id,
            src: img.url,
            alt: img.alt ?? "",
          }))}
        />
      </section>

      {/* Title & Meta - Mobile First */}
      <section className="px-4 pt-4 pb-2 lg:max-w-6xl lg:mx-auto lg:px-6 lg:pt-6">
        <Alert variant="info" className="mb-4">
          <AlertTitle>Booking Information</AlertTitle>
          <AlertDescription>
            Please note that your booking is subject to availability and terms
            and conditions.
          </AlertDescription>
        </Alert>
        {/* Desktop breadcrumb / actions */}
        <div className="hidden lg:flex items-center justify-between mb-4">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <span>{data.organization.name}</span>
            <span className="text-border">/</span>
            <span>{destinationLocations[0]?.location?.city || "Trip"}</span>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="sm"
              className="rounded-full gap-2 text-foreground hover:bg-muted"
              onClick={() => setIsSaved(!isSaved)}
            >
              <Heart
                className={`w-4 h-4 ${isSaved ? "fill-primary text-primary" : ""}`}
              />
              <span>{isSaved ? "Saved" : "Save"}</span>
            </Button>
            <Button
              variant="ghost"
              size="sm"
              className="rounded-full gap-2 text-foreground hover:bg-muted"
            >
              <Share2 className="w-4 h-4" />
              <span>Share</span>
            </Button>
          </div>
        </div>

        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="flex-1 min-w-0">
            {/* Organizer */}
            <div className="flex items-center gap-3 mb-3">
              {data.organization.logo && (
                <img
                  src={data.organization.logo}
                  alt={data.organization.name}
                  className="w-10 h-10 rounded-full border border-border object-cover"
                />
              )}
              <div>
                <span className="text-sm font-semibold text-foreground">
                  {data.organization.name}
                </span>
                <div className="flex items-center gap-1 text-xs text-muted-foreground">
                  <Shield className="w-3 h-3" />
                  <span>Verified Organizer</span>
                </div>
              </div>
            </div>

            <h1 className="text-2xl font-bold text-foreground tracking-tight leading-tight mb-3 lg:text-4xl">
              {data.title}
            </h1>

            {/* Mobile meta row */}
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-muted-foreground">
              {data.numberOfDays > 0 && (
                <div className="flex items-center gap-1.5">
                  <Clock className="w-4 h-4 text-primary" />
                  <span>{data.numberOfDays} days</span>
                </div>
              )}
              {destinationLocations.length > 0 && (
                <div className="flex items-center gap-1.5">
                  <MapPin className="w-4 h-4 text-primary" />
                  <span>
                    {destinationLocations
                      .map((l) => l.location.city)
                      .filter(Boolean)
                      .join(" · ")}
                  </span>
                </div>
              )}
              {data.calendars?.[0]?.places && (
                <div className="flex items-center gap-1.5">
                  <Users className="w-4 h-4 text-primary" />
                  <span>Max {data.calendars[0].places} travelers</span>
                </div>
              )}
              <div className="flex items-center gap-1.5">
                <Star className="w-4 h-4 fill-primary text-primary" />
                <span className="font-medium text-foreground">4.8</span>
                <span>(124 reviews)</span>
              </div>
            </div>
          </div>

          {/* Desktop price badge */}
          <div className="hidden lg:block text-right shrink-0">
            {startingPrice !== null && (
              <div className="bg-muted/50 rounded-xl p-4 border border-border/60">
                <div className="text-sm text-muted-foreground mb-1">
                  Starting from
                </div>
                <div className="text-3xl font-bold text-foreground">
                  {formatCurrency({
                    amount: startingPrice,
                    locale: "fr-DZ",
                    currency: "DZD",
                  })}
                  <span className="text-base font-normal text-muted-foreground">
                    {" "}
                    / person
                  </span>
                </div>
                {maxPrice && maxPrice !== startingPrice && (
                  <div className="text-sm text-muted-foreground mt-1">
                    up to{" "}
                    {formatCurrency({
                      amount: maxPrice,
                      locale: "fr-DZ",
                      currency: "DZD",
                    })}{" "}
                    depending on options
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </section>

      <Separator className="my-4 lg:max-w-6xl lg:mx-auto" />

      {/* Main Content - Mobile: single column, Desktop: 7/5 split */}
      <main className="px-4 pb-32 lg:pb-12 lg:max-w-6xl lg:mx-auto lg:px-6 lg:grid lg:grid-cols-12 lg:gap-8">
        {/* Left Content */}
        <div className="lg:col-span-7 space-y-8 lg:space-y-10">
          {/* Description */}
          {data.description && (
            <section>
              <h2 className="text-lg font-bold mb-3 tracking-tight lg:text-xl">
                About this trip
              </h2>
              <div className="prose prose-sm max-w-none text-muted-foreground leading-relaxed">
                <p className="whitespace-pre-wrap">{data.description}</p>
              </div>
            </section>
          )}

          <Separator />

          {/* Meeting Point */}
          {meetingPoint && (
            <section>
              <h2 className="text-lg font-bold mb-3 tracking-tight lg:text-xl">
                Meeting Point
              </h2>
              <div className="flex items-start gap-3 p-4 rounded-xl bg-muted/30 border border-border/40">
                <MapPin className="w-5 h-5 text-primary mt-0.5 shrink-0" />
                <div>
                  <div className="font-medium text-foreground">
                    {meetingPoint.name}
                  </div>
                  <div className="text-sm text-muted-foreground">
                    {meetingPoint.location.address}
                    {meetingPoint.location.city &&
                      `, ${meetingPoint.location.city}`}
                    {meetingPoint.location.country &&
                      `, ${meetingPoint.location.country}`}
                  </div>
                  {meetingPoint.time && (
                    <div className="text-sm text-primary font-medium mt-1">
                      {format(new Date(meetingPoint.time), "HH:mm")}
                    </div>
                  )}
                </div>
              </div>
            </section>
          )}

          <Separator />

          {/* Included / Excluded from schema */}
          {(includedItems.length > 0 || excludedItems.length > 0) && (
            <section>
              <h2 className="text-lg font-bold mb-3 tracking-tight lg:text-xl">
                What's included
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {includedItems.map((item, idx) => (
                  <div
                    key={idx}
                    className="flex items-center gap-3 p-3 rounded-lg bg-muted/30 border border-border/40"
                  >
                    <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                      <CheckCircle2 className="w-4 h-4 text-primary" />
                    </div>
                    <span className="text-sm font-medium text-foreground">
                      {item}
                    </span>
                  </div>
                ))}
                {excludedItems.map((item, idx) => (
                  <div
                    key={`ex-${idx}`}
                    className="flex items-center gap-3 p-3 rounded-lg bg-muted/20 border border-border/40 opacity-70"
                  >
                    <div className="w-8 h-8 rounded-full bg-muted flex items-center justify-center shrink-0">
                      <XCircle className="w-4 h-4 text-muted-foreground" />
                    </div>
                    <span className="text-sm font-medium text-muted-foreground">
                      {item}
                    </span>
                  </div>
                ))}
              </div>
            </section>
          )}

          <Separator />

          {/* Itinerary with Progressive Disclosure */}
          {data.programs && data.programs.length > 0 && (
            <section>
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-bold tracking-tight lg:text-xl">
                  Itinerary · {data.numberOfDays} days
                </h2>
                <div className="flex gap-2">
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-xs h-8"
                    onClick={expandAllDays}
                  >
                    Expand all
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-xs h-8"
                    onClick={collapseAllDays}
                  >
                    Collapse
                  </Button>
                </div>
              </div>

              <div className="space-y-2">
                {data.programs.map((program) => {
                  const isExpanded = expandedDays.has(program.id);
                  const hasActivities =
                    program.itineraries && program.itineraries.length > 0;

                  return (
                    <Collapsible
                      key={program.id}
                      open={isExpanded}
                      onOpenChange={() => toggleDay(program.id)}
                    >
                      <div className="border border-border/60 rounded-xl overflow-hidden bg-card">
                        <CollapsibleTrigger asChild>
                          <button className="w-full flex items-center gap-3 p-4 text-left hover:bg-muted/30 transition-colors">
                            <div className="shrink-0 w-12 h-12 rounded-xl bg-primary/10 flex flex-col items-center justify-center">
                              <span className="text-[10px] font-semibold text-primary uppercase tracking-wider">
                                Day
                              </span>
                              <span className="text-lg font-bold text-primary leading-none">
                                {program.dayNumber}
                              </span>
                            </div>
                            <div className="flex-1 min-w-0">
                              <h3 className="font-semibold text-foreground text-sm lg:text-base truncate">
                                {program.title}
                              </h3>
                              {hasActivities && (
                                <p className="text-xs text-muted-foreground mt-0.5">
                                  {program.itineraries.length}{" "}
                                  {program.itineraries.length === 1
                                    ? "activity"
                                    : "activities"}
                                </p>
                              )}
                            </div>
                            <div className="shrink-0 w-8 h-8 rounded-full border border-border/60 flex items-center justify-center">
                              {isExpanded ? (
                                <ChevronUp className="w-4 h-4 text-muted-foreground" />
                              ) : (
                                <ChevronDown className="w-4 h-4 text-muted-foreground" />
                              )}
                            </div>
                          </button>
                        </CollapsibleTrigger>

                        <CollapsibleContent>
                          <div className="px-4 pb-4 pt-0">
                            <div className="ml-14 space-y-3">
                              {program.itineraries
                                ?.sort((a, b) => a.order - b.order)
                                .map((itinerary) => (
                                  <div
                                    key={itinerary.id}
                                    className="relative pl-5 pb-4 last:pb-0"
                                  >
                                    <div className="absolute left-0 top-1.5 w-2 h-2 rounded-full bg-primary" />
                                    <div className="absolute left-0.75 top-4 bottom-0 w-px bg-border last:hidden" />
                                    <div className="bg-muted/30 rounded-lg p-4 border border-border/40">
                                      <div className="flex items-start gap-2">
                                        {itinerary.time && (
                                          <Badge
                                            variant="secondary"
                                            className="text-[10px] h-5 px-1.5 shrink-0"
                                          >
                                            {format(
                                              new Date(itinerary.time),
                                              "HH:mm",
                                            )}
                                          </Badge>
                                        )}
                                        <h4 className="font-semibold text-foreground text-sm">
                                          {itinerary.title || "Activity"}
                                        </h4>
                                      </div>
                                      {itinerary.description && (
                                        <p className="text-sm text-muted-foreground leading-relaxed mt-2">
                                          {itinerary.description}
                                        </p>
                                      )}
                                      {itinerary.tripLocation && (
                                        <div className="flex items-center gap-2 text-xs text-muted-foreground mt-3 font-medium">
                                          <MapPin className="w-3.5 h-3.5 text-primary/70" />
                                          <span>
                                            {itinerary.tripLocation.name}
                                            {itinerary.tripLocation.location
                                              .city &&
                                              ` — ${itinerary.tripLocation.location.city}`}
                                            {itinerary.tripLocation.location
                                              .address &&
                                              `, ${itinerary.tripLocation.location.address}`}
                                          </span>
                                        </div>
                                      )}
                                    </div>
                                  </div>
                                ))}
                            </div>
                          </div>
                        </CollapsibleContent>
                      </div>
                    </Collapsible>
                  );
                })}
              </div>
            </section>
          )}

          <Separator />

          {/* Locations Map/List */}
          {destinationLocations.length > 0 && (
            <section>
              <h2 className="text-lg font-bold mb-3 tracking-tight lg:text-xl">
                Destinations
              </h2>
              <div className="space-y-3">
                {destinationLocations
                  .sort((a, b) => a.order - b.order)
                  .map((loc) => (
                    <div
                      key={loc.id}
                      className="flex items-start gap-3 p-4 rounded-xl bg-muted/30 border border-border/40"
                    >
                      <MapPin className="w-5 h-5 text-primary mt-0.5 shrink-0" />
                      <div>
                        <div className="font-medium text-foreground">
                          {loc.name}
                        </div>
                        <div className="text-sm text-muted-foreground">
                          {loc.location.city}
                          {loc.location.country && `, ${loc.location.country}`}
                        </div>
                        {loc.description && (
                          <p className="text-sm text-muted-foreground mt-1 leading-relaxed">
                            {loc.description}
                          </p>
                        )}
                      </div>
                    </div>
                  ))}
              </div>
            </section>
          )}

          <Separator />

          {/* Reviews Preview */}
          <section>
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-bold tracking-tight lg:text-xl">
                  Reviews
                </h2>
                <Badge variant="secondary" className="font-semibold text-xs">
                  4.8 · 124
                </Badge>
              </div>
              <Button
                variant="ghost"
                size="sm"
                className="gap-1 text-primary text-sm"
              >
                View all <ArrowRight className="w-4 h-4" />
              </Button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {[
                {
                  name: "Sarah M.",
                  date: "2 weeks ago",
                  text: "Absolutely incredible experience. The guide was knowledgeable and the itinerary was perfectly paced.",
                },
                {
                  name: "James K.",
                  date: "1 month ago",
                  text: "Best trip I've ever taken. Everything was organized flawlessly and the group was amazing.",
                },
              ].map((review, idx) => (
                <Card key={idx} className="border-border/60 bg-card">
                  <CardContent className="p-4">
                    <div className="flex items-center gap-2 mb-2">
                      <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center">
                        <span className="text-xs font-bold text-primary">
                          {review.name[0]}
                        </span>
                      </div>
                      <div>
                        <div className="text-sm font-semibold text-foreground">
                          {review.name}
                        </div>
                        <div className="text-xs text-muted-foreground">
                          {review.date}
                        </div>
                      </div>
                    </div>
                    <div className="flex gap-0.5 mb-2">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <Star
                          key={star}
                          className="w-3.5 h-3.5 fill-primary text-primary"
                        />
                      ))}
                    </div>
                    <p className="text-sm text-muted-foreground leading-relaxed">
                      {review.text}
                    </p>
                  </CardContent>
                </Card>
              ))}
            </div>
          </section>
        </div>

        {/* Right Sidebar - Desktop */}
        <div className="hidden lg:block lg:col-span-5">
          <div className="sticky top-24 space-y-4">
            {/* Booking Card */}
            <Card className="border-border/60  overflow-hidden">
              <CardHeader className="pb-3">
                <CardTitle className="text-lg">Select your dates</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {data.calendars && data.calendars.length > 0 ? (
                  <>
                    {nextAvailableCalendar && (
                      <div className="bg-primary/5 border border-primary/20 rounded-xl p-4 mb-2">
                        <div className="flex items-center gap-2 mb-2">
                          <Zap className="w-4 h-4 text-primary" />
                          <span className="text-sm font-semibold text-primary">
                            Next available
                          </span>
                        </div>
                        <div className="flex items-center justify-between">
                          <div>
                            <div className="font-semibold text-foreground">
                              {differenceInDays(
                                new Date(nextAvailableCalendar.endingDate),
                                new Date(nextAvailableCalendar.startingDate),
                              ) === 0 ? (
                                format(
                                  new Date(nextAvailableCalendar.startingDate),
                                  "MMM d",
                                )
                              ) : (
                                <>
                                  {format(
                                    new Date(
                                      nextAvailableCalendar.startingDate,
                                    ),
                                    "MMM d",
                                  )}{" "}
                                  -{" "}
                                  {format(
                                    new Date(nextAvailableCalendar.endingDate),
                                    "MMM d, yyyy",
                                  )}
                                </>
                              )}
                            </div>

                            <div className="text-sm text-muted-foreground mt-0.5">
                              {data.numberOfDays}{" "}
                              {pluralize(data.numberOfDays, "day", "days")}
                              {" / "}
                              {formatCurrency({
                                amount: startingPrice ?? 0,
                                locale: "fr-DZ",
                                currency: "DZD",
                              })}{" "}
                              per person
                            </div>
                          </div>
                          <Button
                            size="sm"
                            className="rounded-lg bg-primary text-primary-foreground hover:bg-primary/90 "
                            onClick={() =>
                              handleBookNow(nextAvailableCalendar.id)
                            }
                          >
                            Book
                          </Button>
                        </div>
                        {nextAvailableCalendar.availablePlaces <= 3 &&
                          nextAvailableCalendar.availablePlaces > 0 && (
                            <div className="flex items-center gap-1.5 mt-2 text-xs text-primary font-medium">
                              <TrendingUp className="w-3.5 h-3.5" />
                              Only {nextAvailableCalendar.availablePlaces} spots
                              left — booking fast
                            </div>
                          )}
                      </div>
                    )}

                    <div className="space-y-2">
                      <div className="text-sm font-medium text-muted-foreground mb-2">
                        Other upcoming dates
                      </div>
                      {data.calendars
                        .filter((cal) => cal.id !== nextAvailableCalendar?.id)
                        .slice(0, 4)
                        .map((cal) => {
                          const isSoldOut =
                            cal.availablePlaces <= 0 || cal.status === "FULL";
                          const isCancelled = cal.status === "CANCELLED";
                          const isLowAvailability =
                            cal.availablePlaces > 0 && cal.availablePlaces <= 3;

                          return (
                            <div
                              key={cal.id}
                              onClick={() => {
                                if (!isSoldOut && !isCancelled)
                                  handleBookNow(cal.id);
                              }}
                              className={`group flex items-center gap-3 p-3 rounded-lg border transition-all ${
                                isSoldOut || isCancelled
                                  ? "opacity-50 cursor-not-allowed bg-muted/20 border-dashed border-border/40"
                                  : "cursor-pointer border-border/60 hover:border-primary/40 hover:bg-primary/5"
                              }`}
                            >
                              <div className="shrink-0 w-10 h-10 rounded-lg bg-muted flex items-center justify-center">
                                <Calendar className="w-5 h-5 text-muted-foreground" />
                              </div>
                              <div className="flex-1 min-w-0">
                                <div className="text-sm font-medium text-foreground">
                                  {format(new Date(cal.startingDate), "MMM d")}{" "}
                                  - {format(new Date(cal.endingDate), "MMM d")}
                                </div>
                                <div className="flex items-center gap-2 mt-0.5">
                                  {isSoldOut ? (
                                    <span className="text-xs text-muted-foreground">
                                      Sold out
                                    </span>
                                  ) : isCancelled ? (
                                    <span className="text-xs text-muted-foreground">
                                      Cancelled
                                    </span>
                                  ) : (
                                    <>
                                      <span
                                        className={`text-xs font-medium ${isLowAvailability ? "text-primary" : "text-muted-foreground"}`}
                                      >
                                        {cal.availablePlaces} spots left
                                      </span>
                                      {isLowAvailability && (
                                        <Badge
                                          variant="destructive"
                                          className="text-[10px] h-4 px-1.5"
                                        >
                                          Almost full
                                        </Badge>
                                      )}
                                    </>
                                  )}
                                </div>
                              </div>
                              {!isSoldOut && !isCancelled && (
                                <ArrowRight className="w-4 h-4 text-muted-foreground group-hover:text-primary transition-colors" />
                              )}
                            </div>
                          );
                        })}
                    </div>

                    {data.calendars.length > 5 && (
                      <Button
                        variant="ghost"
                        className="w-full text-sm text-primary gap-1"
                      >
                        View all {data.calendars.length} dates{" "}
                        <ChevronDown className="w-4 h-4" />
                      </Button>
                    )}
                  </>
                ) : (
                  <div className="text-center p-8 bg-muted/30 rounded-xl border border-dashed border-border/60">
                    <Calendar className="w-8 h-8 text-muted-foreground mx-auto mb-3 opacity-50" />
                    <p className="text-muted-foreground font-medium text-sm">
                      No upcoming dates available
                    </p>
                    <p className="text-xs text-muted-foreground mt-1">
                      Check back soon or contact the organizer
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Pricing Options */}
            {data.prices && data.prices.length > 0 && (
              <Card className="border-border/60 ">
                <CardHeader className="pb-3">
                  <CardTitle className="text-lg">Pricing</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-0">
                    {data.prices.map((price, index) => (
                      <div
                        key={price.id}
                        className="flex items-center justify-between py-3 border-b border-border/40 last:border-0"
                      >
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center">
                            <Check className="w-4 h-4 text-primary" />
                          </div>
                          <div>
                            <span className="text-sm font-medium text-foreground">
                              {price.name}
                            </span>
                            {index === 0 && (
                              <Badge
                                variant="secondary"
                                className="ml-2 text-[10px] h-4"
                              >
                                Popular
                              </Badge>
                            )}
                          </div>
                        </div>
                        <span className="font-bold text-foreground">
                          {formatCurrency({
                            amount: Number(price.price),
                            locale: "fr-DZ",
                            currency: "DZD",
                          })}
                        </span>
                      </div>
                    ))}
                  </div>
                  <p className="text-xs text-muted-foreground mt-3 text-center">
                    Prices per person · All taxes included
                  </p>
                </CardContent>
              </Card>
            )}

            {/* Trust Card */}
            <Card className="border-border/60 bg-muted/20">
              <CardContent className="p-4 space-y-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                    <Shield className="w-5 h-5 text-primary" />
                  </div>
                  <div>
                    <div className="text-sm font-semibold text-foreground">
                      Free cancellation
                    </div>
                    <div className="text-xs text-muted-foreground">
                      Up to 30 days before departure
                    </div>
                  </div>
                </div>
                <Separator />
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                    <Users className="w-5 h-5 text-primary" />
                  </div>
                  <div>
                    <div className="text-sm font-semibold text-foreground">
                      Small groups
                    </div>
                    <div className="text-xs text-muted-foreground">
                      Maximum {data.calendars?.[0]?.places || 12} travelers
                    </div>
                  </div>
                </div>
                <Separator />
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                    <Award className="w-5 h-5 text-primary" />
                  </div>
                  <div>
                    <div className="text-sm font-semibold text-foreground">
                      Expert guides
                    </div>
                    <div className="text-xs text-muted-foreground">
                      Professional local guides
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Recent Activity */}
            <div className="flex items-center gap-2 text-sm text-muted-foreground justify-center">
              <TrendingUp className="w-4 h-4 text-primary" />
              <span>
                <strong className="text-foreground">18 people</strong> booked
                this trip in the last 48 hours
              </span>
            </div>
          </div>
        </div>
      </main>

      {/* Mobile Sticky Bottom Bar */}
      <div className="rounded-t-lg fixed bottom-0 left-0 right-0 bg-background border-t border-border/60 p-4 lg:hidden z-50 shadow-[0_-4px_20px_rgba(0,0,0,0.08)]">
        <div className="flex items-center justify-between gap-4">
          <div className="min-w-0">
            {startingPrice !== null && (
              <div>
                <span className="text-xl font-bold text-foreground">
                  {formatCurrency({
                    amount: startingPrice,
                    locale: "fr-DZ",
                    currency: "DZD",
                  })}
                </span>
                <span className="text-sm text-muted-foreground"> / person</span>
              </div>
            )}
            {nextAvailableCalendar && (
              <div className="text-xs text-muted-foreground truncate">
                Next:{" "}
                {format(new Date(nextAvailableCalendar.startingDate), "MMM d")}
              </div>
            )}
          </div>
          <Button
            className="rounded-xl bg-primary text-primary-foreground hover:bg-primary/90 px-6 h-12 text-base font-semibold shadow-lg shrink-0"
            onClick={() =>
              nextAvailableCalendar && handleBookNow(nextAvailableCalendar.id)
            }
            disabled={!nextAvailableCalendar}
          >
            Book Now
          </Button>
        </div>
      </div>

      <Drawer
        open={isBookingOpen}
        onOpenChange={setIsBookingOpen}
        // bottom on mobile, right on desktop — swipeDirection is auto-derived
        position={isDesktop ? "right" : "bottom"}
      >
        {/*
         * DrawerTrigger is intentionally omitted here because the parent controls
         * open state externally (setIsBookingOpen(true) from a button elsewhere).
         * If you need a standalone trigger button, wrap it: <DrawerTrigger asChild>…
         */}

        <DrawerPopup
          // inset variant only makes sense on desktop (adds spacing around panel)
          variant={isDesktop ? "inset" : "default"}
          showBar={!isDesktop} // drag-handle only on mobile bottom sheet
          showCloseButton // × button always visible
          className={
            isDesktop
              ? "w-full max-w-md flex flex-col" // fixed right-panel width on desktop
              : "flex flex-col max-h-[92dvh]" // cap height on mobile
          }
        >
          {/* ── Content — BookingWizard handles its own nested steps ─────────── */}
          <DrawerPanel scrollable scrollFade className="flex-1 min-h-0 p-0">
            {isBookingOpen && (
              <BookingWizard
                trip={data}
                initialCalendarId={selectedCalendarId}
                onClose={() => setIsBookingOpen(false)}
              />
            )}
          </DrawerPanel>
        </DrawerPopup>
      </Drawer>
    </div>
  );
}
