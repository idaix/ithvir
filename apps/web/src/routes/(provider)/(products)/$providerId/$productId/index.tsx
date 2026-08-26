import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { TRPCClientError } from "@trpc/client";
import { format } from "date-fns";
import { fr } from "date-fns/locale";
import { Clock, Heart, MapPin, Users } from "lucide-react";
import { useMemo, useState } from "react";
import ImageGallery from "@/components/gallery";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";

import {
	Collapsible,
	CollapsibleContent,
	CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { Drawer, DrawerPanel, DrawerPopup } from "@/components/ui/drawer";
import { Separator } from "@/components/ui/separator";
import BookingWizard from "@/features/booking/booking-wizard";
import Footer from "@/features/landing-page/components/footer";
import { DestinationMap } from "@/features/landing-page/components/map";
import PointCard from "@/features/landing-page/components/point-card";
import ShareDialog from "@/features/landing-page/components/share-dialog";
import { useMediaQuery } from "@/hooks/use-media-query"; // from coss ui
import { formatCurrency } from "@/lib/utils";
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

	const isDesktop = useMediaQuery("(min-width: 768px)");

	return (
		<div className="min-h-screen bg-background text-foreground">
			{/* Mobile Sticky Top Bar (shows on scroll) - simplified, use IntersectionObserver in prod */}
			<div className="sticky top-0 z-40 mb-1 rounded-b-xl border-border/30 border-b bg-background/95 drop-shadow-md backdrop-blur-md lg:hidden">
				<div className="flex h-14 items-center gap-3 px-4">
					<Avatar className="rounded-md">
						<AvatarImage src={data.organization.logo ?? ""} alt={data.title} />
						<AvatarFallback>
							<Link to="/">
								<img src="/ithvir-full-circle.svg" alt="Ithvir logo" />
							</Link>
						</AvatarFallback>
					</Avatar>
					<h2 className="flex-1 truncate font-semibold text-foreground text-sm">
						{data.title}
					</h2>
				</div>
			</div>
			{/* Desktop Sticky Top Bar */}
			<div className="sticky top-0 z-40 hidden border-border/60 border-b bg-background/95 backdrop-blur-md lg:block">
				<div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-6">
					<div className="flex items-center gap-4 overflow-hidden">
						<Avatar className="rounded-md">
							<AvatarImage
								src={data.organization.logo ?? ""}
								alt={data.title}
							/>
							<AvatarFallback>
								<Link to="/">
									<img src="/ithvir-full-circle.svg" alt="Ithvir logo" />
								</Link>
							</AvatarFallback>
						</Avatar>
						<h2 className="max-w-md truncate font-semibold text-foreground">
							{data.title}
						</h2>
					</div>
					<div className="flex items-center gap-3">
						{startingPrice !== null && (
							<div className="text-right">
								<span className="text-muted-foreground text-sm">From</span>
								<span className="ml-1 font-bold text-foreground">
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
			{/* Title & Meta - Mobile First */}
			<section className="px-4 pt-4 pb-2 lg:mx-auto lg:max-w-6xl lg:px-6 lg:pt-6">
				{/* Desktop breadcrumb / actions */}
				<div className="mb-4 hidden items-center justify-between lg:flex">
					<div className="flex items-center gap-2 text-muted-foreground text-sm">
						<span>{data.organization.name}</span>
						<span className="text-border">/</span>
						<span>{destinationLocations[0]?.location?.city || "Trip"}</span>
					</div>
					<div className="flex items-center gap-2">
						<Button
							variant="ghost"
							size="sm"
							className="gap-2 rounded-full text-foreground hover:bg-muted"
							onClick={() => setIsSaved(!isSaved)}
						>
							<Heart
								className={`h-4 w-4 ${isSaved ? "fill-primary text-primary" : ""}`}
							/>
							<span>{isSaved ? "Saved" : "Save"}</span>
						</Button>
						<ShareDialog title="Share" shareUrl={"x"} />
					</div>
				</div>

				<div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
					<div className="min-w-0 flex-1">
						<h1 className="mb-3 font-bold text-2xl text-foreground leading-tight tracking-tight lg:text-4xl">
							{data.title}
						</h1>

						{/* Mobile meta row */}
						<div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-muted-foreground text-sm">
							{data.numberOfDays > 0 && (
								<div className="flex items-center gap-1.5">
									<Clock className="h-4 w-4 text-primary" />
									<span>{data.numberOfDays} days</span>
								</div>
							)}
							{destinationLocations.length > 0 && (
								<div className="flex items-center gap-1.5">
									<MapPin className="h-4 w-4 text-primary" />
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
									<Users className="h-4 w-4 text-primary" />
									<span>Max {data.calendars[0].places} travelers</span>
								</div>
							)}
						</div>
					</div>
				</div>
			</section>

			<Separator className="mx-auto my-4 max-w-[90%] lg:max-w-6xl" />
			{/* Main Content - Mobile: single column, Desktop: 7/5 split */}
			<main className="px-4 pb-32 lg:mx-auto lg:grid lg:max-w-6xl lg:grid-cols-12 lg:gap-8 lg:px-6 lg:pb-12">
				{/* Left Content */}
				<div className="space-y-8 lg:col-span-7 lg:space-y-10">
					{/* Description */}
					{data.description && (
						<section>
							<h2 className="mb-3 font-bold text-lg tracking-tight lg:text-xl">
								About this Activity
							</h2>
							<div className="prose prose-sm max-w-none text-muted-foreground leading-relaxed">
								<p className="whitespace-pre-wrap">{data.description}</p>
							</div>
						</section>
					)}

					<Separator />

					{/* Itinerary with Progressive Disclosure */}
					{data.programs && data.programs.length > 0 && (
						<section>
							{/* Minimal header */}
							<div className="mb-8 flex items-baseline justify-between">
								<h2 className="font-semibold text-foreground text-xl tracking-tight">
									Trip Itinerary
								</h2>
								<span className="text-muted-foreground text-sm">
									{data.numberOfDays} days
								</span>
							</div>

							<DestinationMap destinationLocations={destinationLocations} />

							<div className="mt-4 space-y-1">
								{data.programs.map((program) => {
									const hasActivities =
										program.itineraries && program.itineraries.length > 0;

									return (
										<Collapsible key={program.id} open>
											{/* Day header — clean, borderless, full-width trigger */}
											<CollapsibleTrigger
												render={
													<button
														type="button"
														className="group flex w-full items-center gap-4 py-4 text-left transition-colors hover:text-foreground"
													>
														<span className="w-12 shrink-0 font-medium text-muted-foreground text-sm tabular-nums">
															Day {program.dayNumber}
														</span>
														<span className="flex-1 truncate font-medium text-foreground text-sm">
															{program.title}
														</span>
														{hasActivities && (
															<span className="hidden text-muted-foreground text-xs sm:block">
																{program.itineraries.length}{" "}
																{program.itineraries.length === 1
																	? "stop"
																	: "stops"}
															</span>
														)}
													</button>
												}
											/>

											<CollapsibleContent>
												{/* Timeline content — subtle vertical line, no cards */}
												<div className="pb-6">
													<div className="relative ml-3 space-y-0">
														{/* Vertical connecting line */}
														<div className="absolute top-2 bottom-2 left-1.25 w-px bg-border" />

														{program.itineraries
															?.sort((a, b) => a.order - b.order)
															.map((itinerary, idx, arr) => {
																const _isLast = idx === arr.length - 1;

																return (
																	<div
																		key={itinerary.id}
																		className="relative pb-8 pl-8 last:pb-0"
																	>
																		{/* Timeline dot */}
																		<div className="absolute top-1.5 left-0 h-2.75 w-2.75 rounded-full border-2 border-background bg-info ring-1 ring-border" />

																		{/* Activity content — no card, no border */}
																		<div className="space-y-1.5">
																			<div className="flex items-baseline gap-3">
																				{itinerary.time && (
																					<span className="font-medium text-muted-foreground text-xs tabular-nums">
																						{format(
																							new Date(itinerary.time),
																							"HH:mm",
																						)}
																					</span>
																				)}
																				<h4 className="font-semibold text-foreground text-sm">
																					{itinerary.title || "Activity"}
																				</h4>
																			</div>

																			{itinerary.description && (
																				<p className="max-w-prose text-sm leading-relaxed">
																					{itinerary.description}
																				</p>
																			)}

																			{itinerary.tripLocation && (
																				<div className="flex items-center pt-1 text-muted-foreground">
																					<MapPin className="me-1.5 h-4 w-4" />
																					<span className="truncate text-xs">
																						{itinerary.tripLocation.name}
																					</span>
																				</div>
																			)}
																		</div>
																	</div>
																);
															})}
													</div>
												</div>
											</CollapsibleContent>
										</Collapsible>
									);
								})}
							</div>
						</section>
					)}

					<Separator />

					{/* Meeting Point */}
					{meetingPoints.length > 0 && (
						<section>
							<h2 className="mb-3 font-bold text-lg tracking-tight lg:text-xl">
								Meeting points
							</h2>
							<div className="">
								{meetingPoints
									.sort((a, b) => a.order - b.order)
									.map((loc) => (
										<PointCard key={loc.id} point={loc} />
									))}
							</div>
						</section>
					)}

					<Separator />

					{/* Included / Excluded from schema */}
					{data.included && (
						<section>
							<h2 className="mb-3 font-bold text-lg tracking-tight lg:text-xl">
								What's included
							</h2>

							<div className="prose prose-sm max-w-none text-muted-foreground leading-relaxed">
								<p className="whitespace-pre-wrap">{data.included}</p>
							</div>
						</section>
					)}
					{data.excluded && (
						<section>
							<h2 className="mb-3 font-bold text-lg tracking-tight lg:text-xl">
								What's excluded
							</h2>

							<div className="prose prose-sm max-w-none text-muted-foreground leading-relaxed">
								<p className="whitespace-pre-wrap">{data.excluded}</p>
							</div>
						</section>
					)}
				</div>
			</main>
			{/* Mobile Sticky Bottom Bar */}
			<div className="fixed right-0 bottom-0 left-0 z-50 rounded-t-lg border-border/60 border-t bg-background px-4 py-2 shadow-[0_-4px_20px_rgba(0,0,0,0.08)] lg:hidden">
				<div className="flex items-center justify-between gap-4">
					<div className="min-w-0">
						{startingPrice !== null && (
							<div>
								<p className="">From</p>
								<span className="font-bold text-foreground text-xl">
									{formatCurrency({
										amount: startingPrice,
										locale: "fr-DZ",
										currency: "DZD",
									})}
								</span>
								<span className="text-muted-foreground text-sm">
									{" "}
									per person
								</span>
							</div>
						)}
						{nextAvailableCalendar && (
							<div className="truncate text-muted-foreground text-xs">
								Next :{" "}
								{format(new Date(nextAvailableCalendar.startingDate), "d MMM", {
									locale: fr,
								})}
							</div>
						)}
					</div>
					<Button
						variant="default"
						// className="flex-1"
						size={"lg"}
						onClick={() =>
							nextAvailableCalendar && handleBookNow(nextAvailableCalendar.id)
						}
						disabled={!nextAvailableCalendar}
					>
						Book Now
					</Button>
				</div>
			</div>

			<Footer />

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
							? "flex w-full max-w-md flex-col" // fixed right-panel width on desktop
							: "flex max-h-[92dvh] flex-col" // cap height on mobile
					}
				>
					{/* ── Content — BookingWizard handles its own nested steps ─────────── */}
					<DrawerPanel scrollable scrollFade className="min-h-0 flex-1 p-0">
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
