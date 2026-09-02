import { useMutation } from "@tanstack/react-query";
import { createFileRoute, notFound } from "@tanstack/react-router";
import { TRPCClientError } from "@trpc/client";
import { MapPin } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import ImageGallery from "@/components/gallery";
import { Separator } from "@/components/ui/separator";
import Footer from "@/features/landing-page/components/footer";
import TripBookingDrawer from "@/features/trips/components/trip-detail/booking-drawer";
import TripDescriptionSection from "@/features/trips/components/trip-detail/description-section";
import TripIncludedExcludedSection from "@/features/trips/components/trip-detail/included-excluded-section";
import TripItinerarySection from "@/features/trips/components/trip-detail/itinerary-section";
import TripMeetingPointsSection from "@/features/trips/components/trip-detail/meeting-points-section";
import TripMobileBookingBar from "@/features/trips/components/trip-detail/mobile-booking-bar";
import TripStickyHeader from "@/features/trips/components/trip-detail/sticky-header";
import TripTitleMeta from "@/features/trips/components/trip-detail/title-meta";
import { getOrCreateVisitorId } from "@/lib/visitor";
import { queryClient, trpc } from "@/utils/trpc";

export const Route = createFileRoute(
	"/(provider)/(products)/$providerId/$productId/",
)({
	loader: async ({ params: { providerId, productId } }) => {
		try {
			if (!providerId || !productId) {
				throw notFound();
			}

			const data = await queryClient.ensureQueryData(
				trpc.trip.getPublished.queryOptions({
					organizationSlug: providerId,
					tripSlug: productId,
				}),
			);

			if (!data) {
				throw notFound();
			}

			return { data };
		} catch (error) {
			if (
				error instanceof TRPCClientError &&
				error.data?.code === "NOT_FOUND"
			) {
				throw notFound();
			}

			throw error; // Let TanStack Router error boundary handle server/network errors
		}
	},

	component: RouteComponent,

	notFoundComponent: () => {
		return (
			<div className="flex min-h-screen items-center justify-center bg-background">
				<div className="space-y-3 text-center">
					<div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-muted">
						<MapPin className="h-8 w-8 text-muted-foreground/50" />
					</div>

					<h1 className="font-bold text-2xl text-foreground">Trip not found</h1>

					<p className="mx-auto max-w-sm text-muted-foreground">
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
	const [isSaved, setIsSaved] = useState(false);

	const recordView = useMutation(trpc.trip.recordView.mutationOptions());
	const viewRecordedRef = useRef(false);

	useEffect(() => {
		if (viewRecordedRef.current) return;
		viewRecordedRef.current = true;

		recordView.mutate({
			organizationSlug: data.organization.slug,
			tripSlug: data.slug,
			sessionId: getOrCreateVisitorId(),
			referrer: typeof document !== "undefined" ? document.referrer : null,
		});
	}, [data.organization.slug, data.slug, recordView]);

	// All images from schema
	const allImages = useMemo(() => {
		const images = data.medias?.filter((m) => m.type === "IMAGE") || [];
		return images.sort((a, b) => a.order - b.order);
	}, [data.medias]);

	// Pricing
	const startingPrice = data.prices?.length
		? Math.min(
				...data.prices
					.filter((p) => p.name === "Adult")
					.map((p) => Number(p.price)),
			)
		: null;

	// Locations: primary destinations (not meeting/drop-off points)
	const destinationLocations =
		data.locations?.filter((l) => l.type === "DESTINATION") || [];
	const meetingPoints =
		data.locations?.filter((l) => l.type === "MEETING_POINT") || [];

	// Next available calendar
	const nextAvailableCalendar = data.calendars?.find(
		(cal) =>
			cal.availablePlaces > 0 &&
			cal.status === "ACTIVE" &&
			new Date(cal.startingDate) > new Date(), // starting date must be in the future
	);

	const handleBookNow = (calendarId: string) => {
		setSelectedCalendarId(calendarId);
		setIsBookingOpen(true);
	};

	return (
		<div className="min-h-screen bg-background text-foreground">
			<TripStickyHeader
				title={data.title}
				organizationLogo={data.organization.logo}
				startingPrice={startingPrice}
				nextCalendar={nextAvailableCalendar}
				onBookNow={handleBookNow}
			/>

			{/* Image Gallery - Mobile First */}
			<section className="relative w-full overflow-x-hidden px-4 lg:mx-auto lg:max-w-6xl lg:px-6 lg:pt-8">
				<ImageGallery
					title={data.title}
					images={allImages.map((img) => ({
						id: img.id,
						src: img.url,
						alt: img.alt ?? "",
					}))}
				/>
			</section>

			<TripTitleMeta
				title={data.title}
				organizationName={data.organization.name}
				destinationLocations={destinationLocations}
				numberOfDays={data.numberOfDays}
				maxTravelers={data.calendars?.[0]?.places ?? null}
				isSaved={isSaved}
				onToggleSave={() => setIsSaved(!isSaved)}
			/>

			<Separator className="mx-auto my-4 max-w-[90%] lg:max-w-6xl" />

			{/* Main Content - Mobile: single column, Desktop: 7/5 split */}
			<main className="px-4 pb-32 lg:mx-auto lg:grid lg:max-w-6xl lg:grid-cols-12 lg:gap-8 lg:px-6 lg:pb-12">
				{/* Left Content */}
				<div className="space-y-8 lg:col-span-7 lg:space-y-10">
					<TripDescriptionSection description={data.description} />

					<Separator />

					<TripItinerarySection
						programs={data.programs}
						numberOfDays={data.numberOfDays}
						destinationLocations={destinationLocations}
					/>

					<Separator />

					<TripMeetingPointsSection meetingPoints={meetingPoints} />

					<Separator />

					<TripIncludedExcludedSection
						included={data.included}
						excluded={data.excluded}
					/>
				</div>
			</main>

			<TripMobileBookingBar
				startingPrice={startingPrice}
				nextCalendar={nextAvailableCalendar}
				onBookNow={handleBookNow}
			/>

			<Footer />

			<TripBookingDrawer
				open={isBookingOpen}
				onOpenChange={setIsBookingOpen}
				trip={data}
				initialCalendarId={selectedCalendarId}
			/>
		</div>
	);
}
