import { format } from "date-fns";
import { MapPin } from "lucide-react";
import {
	Collapsible,
	CollapsibleContent,
	CollapsibleTrigger,
} from "@/components/ui/collapsible";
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
												{program.itineraries.length === 1 ? "stop" : "stops"}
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
																		{format(new Date(itinerary.time), "HH:mm")}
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
	);
}
