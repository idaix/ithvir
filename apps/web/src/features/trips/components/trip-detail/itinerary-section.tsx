import { format } from "date-fns";
import { ClockIcon, MapPin } from "lucide-react";
import {
	Collapsible,
	CollapsibleContent,
	CollapsibleTrigger,
} from "@/components/ui/collapsible";
import {
	Timeline,
	TimelineContent,
	TimelineDate,
	TimelineHeader,
	TimelineIndicator,
	TimelineItem,
	TimelineSeparator,
	TimelineTitle,
} from "@/components/ui/timeline";
import { DestinationMap } from "@/features/landing-page/components/map";
import type { TripLocation, TripProgram } from "@/features/trips/type";

interface TripItinerarySectionProps {
	programs: TripProgram[];
	numberOfDays: number;
	destinationLocations: TripLocation[];
}

export default function TripItinerarySection({
	programs,
	numberOfDays,
	destinationLocations,
}: TripItinerarySectionProps) {
	if (programs.length === 0) return null;

	return (
		<section>
			{/* Minimal header */}
			<div className="mb-8 flex items-baseline justify-between">
				<h2 className="font-semibold text-foreground text-xl tracking-tight">
					Trip Itinerary
				</h2>
				<span className="text-muted-foreground text-sm">
					{numberOfDays} days
				</span>
			</div>

			<DestinationMap destinationLocations={destinationLocations} />

			<div className="mt-4 space-y-1">
				{programs.map((program) => {
					const itineraries = [...(program.itineraries ?? [])].sort(
						(a, b) => a.order - b.order,
					);
					const hasActivities = itineraries.length > 0;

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
												{itineraries.length}{" "}
												{itineraries.length === 1 ? "stop" : "stops"}
											</span>
										)}
									</button>
								}
							/>

							<CollapsibleContent>
								<div className="pb-6">
									{hasActivities ? (
										<Timeline
											defaultValue={itineraries.length}
											className="w-full"
										>
											{itineraries.map((itinerary, index) => (
												<TimelineItem key={itinerary.id} step={index - 1}>
													<TimelineHeader>
														{itinerary.time && (
															<TimelineDate className="mb-0 flex items-center gap-1 font-normal">
																<ClockIcon className="size-3 shrink-0" />
																{format(new Date(itinerary.time), "HH:mm")}
															</TimelineDate>
														)}
														<TimelineTitle>
															{itinerary.description ||
																itinerary.title ||
																"Activity"}
														</TimelineTitle>
													</TimelineHeader>

													<TimelineIndicator />
													<TimelineSeparator />

													{itinerary.tripLocation && (
														<TimelineContent>
															<div className="flex items-center text-muted-foreground">
																<MapPin className="me-1.5 size-4 shrink-0" />
																<span className="truncate text-xs">
																	{itinerary.tripLocation.name}
																</span>
															</div>
														</TimelineContent>
													)}
												</TimelineItem>
											))}
										</Timeline>
									) : (
										<div className="py-2 text-muted-foreground text-sm">
											No activities planned for this day.
										</div>
									)}
								</div>
							</CollapsibleContent>
						</Collapsible>
					);
				})}
			</div>
		</section>
	);
}
