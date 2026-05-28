import { queryClient, trpc } from "@/utils/trpc";
import { createFileRoute, notFound } from "@tanstack/react-router";
import {
  Calendar,
  Clock,
  MapPin,
  Euro,
  Info,
  Image as ImageIcon,
  Check,
  Users,
} from "lucide-react";
import { format } from "date-fns";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { useState } from "react";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from "@/components/ui/sheet";
import BookingWizard from "@/components/booking-wizard";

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
        <div className="text-center space-y-2">
          <h1 className="text-2xl font-bold text-foreground">Trip not found</h1>
          <p className="text-muted-foreground">
            The trip you are looking for does not exist or has been removed.
          </p>
        </div>
      </div>
    );
  },
});

function RouteComponent() {
  const { data } = Route.useLoaderData();
  const [imageError, setImageError] = useState(false);
  const [isBookingOpen, setIsBookingOpen] = useState(false);
  const [selectedCalendarId, setSelectedCalendarId] = useState("");

  const heroMedia = data.medias?.find((m) => m.type === "IMAGE");
  const startingPrice = data.prices?.length
    ? Math.min(...data.prices.map((p) => Number(p.price)))
    : null;

  return (
    <div className="min-h-screen bg-background text-foreground pb-24">
      {/* Hero Section */}
      <section className="relative w-full h-[60vh] min-h-[450px] bg-muted overflow-hidden">
        {heroMedia && !imageError ? (
          <img
            src={heroMedia.url}
            alt={heroMedia.alt || data.title}
            className="w-full h-full object-cover"
            onError={() => setImageError(true)}
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center bg-muted">
            <ImageIcon className="w-12 h-12 text-muted-foreground/40 mb-2" />
            <span className="text-sm text-muted-foreground">
              No image available
            </span>
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-background/90 via-background/40 to-transparent" />

        <div className="absolute bottom-0 left-0 w-full p-6 md:p-12 md:pb-16 max-w-6xl mx-auto">
          <div className="flex items-center gap-3 mb-5">
            {data.organization.logo && (
              <img
                src={data.organization.logo}
                alt={data.organization.name}
                className="w-10 h-10 rounded-full border-2 border-primary/20 shadow-sm object-cover"
              />
            )}
            <span className="text-primary-foreground/95 text-sm font-semibold tracking-widest uppercase drop-shadow-md">
              {data.organization.name}
            </span>
          </div>
          <h1 className="text-4xl md:text-6xl font-extrabold text-primary-foreground tracking-tight mb-6 drop-shadow-sm leading-tight max-w-4xl">
            {data.title}
          </h1>
          <div className="flex flex-wrap items-center gap-3 text-primary-foreground/90 text-sm md:text-base font-medium">
            {data.numberOfDays && (
              <Badge
                variant="secondary"
                className="bg-background/20 backdrop-blur-md text-primary-foreground border border-primary-foreground/10 hover:bg-background/30 gap-2 px-4 py-2 h-auto text-sm"
              >
                <Clock className="w-4 h-4" />
                <span>{data.numberOfDays} Days</span>
              </Badge>
            )}
            {data.locations && data.locations.length > 0 && (
              <Badge
                variant="secondary"
                className="bg-background/20 backdrop-blur-md text-primary-foreground border border-primary-foreground/10 hover:bg-background/30 gap-2 px-4 py-2 h-auto text-sm"
              >
                <MapPin className="w-4 h-4" />
                <span>{data.locations[0].location.city}</span>
              </Badge>
            )}
            {startingPrice !== null && (
              <Badge className="bg-primary text-primary-foreground hover:bg-primary/90 gap-2 px-4 py-2 h-auto text-sm shadow-lg">
                <Euro className="w-4 h-4" />
                <span>From €{startingPrice}</span>
              </Badge>
            )}
          </div>
        </div>
      </section>

      <main className="max-w-6xl mx-auto px-6 py-12 md:py-20 grid grid-cols-1 lg:grid-cols-3 gap-12 lg:gap-24">
        {/* Left Content Column */}
        <div className="lg:col-span-2 space-y-20">
          {/* Description */}
          {data.description && (
            <section>
              <h2 className="text-3xl font-bold mb-6 tracking-tight">
                About this trip
              </h2>
              <div className="prose prose-lg dark:prose-invert max-w-none">
                <p className="text-muted-foreground leading-relaxed whitespace-pre-wrap">
                  {data.description}
                </p>
              </div>
            </section>
          )}

          {/* Itinerary */}
          {data.programs && data.programs.length > 0 && (
            <section>
              <h2 className="text-3xl font-bold mb-10 tracking-tight">
                Itinerary
              </h2>
              <div className="space-y-0">
                {data.programs.map((program, programIndex) => (
                  <div key={program.id} className="relative group">
                    <div className="md:grid md:grid-cols-[120px_1fr] items-start">
                      <div className="mb-3 md:mb-0 pt-1">
                        <Badge
                          variant="outline"
                          className="uppercase tracking-widest text-muted-foreground font-bold"
                        >
                          Day {program.dayNumber}
                        </Badge>
                      </div>
                      <div className="border-l-2 border-border/60 pl-8 pb-12 relative group-last:border-transparent group-last:pb-0">
                        <div className="absolute w-4 h-4 bg-background border-2 border-primary rounded-full -left-[9px] top-1.5 shadow-sm" />
                        <h3 className="text-xl font-bold mb-6 text-foreground">
                          {program.title}
                        </h3>

                        {program.itineraries &&
                          program.itineraries.length > 0 && (
                            <div className="grid gap-4">
                              {program.itineraries.map((itinerary) => (
                                <Card
                                  key={itinerary.id}
                                  className="bg-muted/30 hover:bg-muted/50 transition-colors border-border/40"
                                >
                                  <CardContent className="p-5">
                                    <h4 className="font-semibold text-foreground text-lg mb-1">
                                      {itinerary.title || "Activity"}
                                    </h4>
                                    {itinerary.description && (
                                      <p className="text-muted-foreground mt-2 leading-relaxed">
                                        {itinerary.description}
                                      </p>
                                    )}
                                    {itinerary.tripLocation && (
                                      <div className="flex items-center gap-2 text-sm text-muted-foreground mt-4 font-medium">
                                        <MapPin className="w-4 h-4 text-primary/70" />
                                        <span>
                                          {itinerary.tripLocation.location.city}
                                          {itinerary.tripLocation.location
                                            .address
                                            ? ` - ${itinerary.tripLocation.location.address}`
                                            : ""}
                                        </span>
                                      </div>
                                    )}
                                  </CardContent>
                                </Card>
                              ))}
                            </div>
                          )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>

        {/* Right Sticky Sidebar */}
        <div className="relative">
          <div className="sticky top-8 space-y-6">
            {/* Booking Card */}
            <Card className="border-border/60 shadow-sm">
              <CardHeader>
                <CardTitle className="text-2xl">Select a Date</CardTitle>
              </CardHeader>
              <CardContent>
                {data.calendars && data.calendars.length > 0 ? (
                  <div className="space-y-4">
                    {data.calendars.map((cal) => {
                      const isSoldOut = cal.availablePlaces <= 0 || cal.status === "FULL";
                      const isCancelled = cal.status === "CANCELLED";

                      return (
                        <div
                          key={cal.id}
                          onClick={() => {
                            if (!isSoldOut && !isCancelled) {
                              setSelectedCalendarId(cal.id);
                              setIsBookingOpen(true);
                            }
                          }}
                          className={`group flex flex-col p-5 rounded-xl border border-border/60 bg-muted/20 hover:border-primary/40 hover:bg-primary/5 transition-all ${
                            (isSoldOut || isCancelled)
                              ? "opacity-50 cursor-not-allowed bg-muted/5 border-dashed"
                              : "cursor-pointer"
                          }`}
                        >
                          <div className="flex items-center gap-3 mb-3">
                            <div className="p-2 bg-background rounded-lg border border-border/50 group-hover:border-primary/20 transition-colors">
                              <Calendar className="w-5 h-5 text-foreground" />
                            </div>
                            <span className="font-semibold text-foreground">
                              {format(new Date(cal.startingDate), "MMM d")} -{" "}
                              {format(new Date(cal.endingDate), "MMM d, yyyy")}
                            </span>
                          </div>
                          <div className="flex items-center justify-between mt-1">
                            <div className="flex items-center gap-1.5">
                              <Users className="w-3.5 h-3.5 text-primary" />
                              <span className="text-sm font-medium text-primary">
                                {isSoldOut
                                  ? "Sold Out"
                                  : isCancelled
                                    ? "Cancelled"
                                    : `${cal.availablePlaces} spots left`}
                              </span>
                            </div>
                            <Button
                              size="sm"
                              className="rounded-xl shadow-sm cursor-pointer"
                              disabled={isSoldOut || isCancelled}
                            >
                              Book Now
                            </Button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="text-center p-8 bg-muted/30 rounded-xl border border-dashed border-border/60">
                    <Info className="w-8 h-8 text-muted-foreground mx-auto mb-3 opacity-50" />
                    <p className="text-muted-foreground font-medium">
                      No upcoming dates available right now.
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Prices List */}
            {data.prices && data.prices.length > 0 && (
              <Card className="border-border/60 shadow-sm">
                <CardHeader>
                  <CardTitle className="text-xl">Pricing Options</CardTitle>
                </CardHeader>
                <CardContent>
                  <ul className="space-y-0">
                    {data.prices.map((price, index) => (
                      <li
                        key={price.id}
                        className="flex items-center justify-between py-4 border-b border-border/40 last:border-0"
                      >
                        <div className="flex items-center gap-2">
                          <Check className="w-4 h-4 text-primary" />
                          <span className="text-muted-foreground font-medium">
                            {price.name}
                          </span>
                        </div>
                        <span className="font-bold text-lg">
                          €{price.price}
                        </span>
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </main>

      {/* Booking Wizard Dialog Sheet */}
      <Sheet open={isBookingOpen} onOpenChange={setIsBookingOpen}>
        <SheetContent className="w-[calc(100%-(--spacing(12)))] max-w-md p-0 flex flex-col h-full bg-background border-l border-border shadow-xl">
          <SheetHeader className="px-6 pt-6 pb-4 border-b border-border/60">
            <SheetTitle className="text-xl font-bold tracking-tight text-foreground">
              Book Your Trip
            </SheetTitle>
            <SheetDescription className="text-muted-foreground text-sm">
              Complete the steps to request reservations for <strong className="text-foreground">{data.title}</strong>.
            </SheetDescription>
          </SheetHeader>
          <div className="flex-1 min-h-0">
            {isBookingOpen && (
              <BookingWizard
                trip={data}
                initialCalendarId={selectedCalendarId}
                onClose={() => setIsBookingOpen(false)}
              />
            )}
          </div>
        </SheetContent>
      </Sheet>
    </div>
  );
}
