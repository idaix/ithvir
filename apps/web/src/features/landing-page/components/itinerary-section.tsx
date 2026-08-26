"use client";

import { format } from "date-fns";
import { MapPin } from "lucide-react";
import { BouncyAccordion } from "@/components/ui/bouncy-accordion";

interface ItineraryProgram {
	id: string;
	dayNumber: number;
	title: string;
	itineraries?: Array<{
		id: string;
		order: number;
		time?: string | null;
		title?: string | null;
		description?: string | null;
		tripLocation?: {
			name: string;
			location: {
				city?: string | null;
				address?: string | null;
			};
		};
	}>;
}

interface ItinerarySectionProps {
	data: {
		numberOfDays: number;
		programs: ItineraryProgram[];
	};
}

export function ItinerarySection({ data }: ItinerarySectionProps) {
	const accordionItems = data.programs.map((program) => {
		const itineraries = [...(program.itineraries ?? [])].sort(
			(a, b) => a.order - b.order,
		);

		const hasActivities = itineraries.length > 0;

		return {
			id: program.id,

			title: program.title,

			description: hasActivities
				? `${itineraries.length} ${itineraries.length === 1 ? "stop" : "stops"}`
				: "No activities planned",

			icon: (
				<div className="flex h-12 w-12 flex-col items-center justify-center rounded-2xl bg-primary/5">
					<span className="text-[10px] text-muted-foreground uppercase tracking-wider">
						Day
					</span>
					<span className="font-semibold text-lg leading-none">
						{program.dayNumber}
					</span>
				</div>
			),

			content: hasActivities ? (
				<div className="py-4">
					<div className="space-y-8">
						{itineraries.map((itinerary, index) => (
							<div key={itinerary.id} className="flex gap-4">
								{/* Timeline */}
								<div className="flex flex-col items-center">
									<div className="mt-2 h-2 w-2 rounded-full bg-primary" />

									{index !== itineraries.length - 1 && (
										<div className="mt-2 w-px flex-1 bg-border" />
									)}
								</div>

								{/* Content */}
								<div className="min-w-0 flex-1 pb-8">
									{itinerary.time && (
										<p className="mb-2 font-medium text-muted-foreground text-xs tracking-wide">
											{format(new Date(itinerary.time), "HH:mm")}
										</p>
									)}

									<h4 className="font-semibold text-base tracking-tight">
										{itinerary.title || "Activity"}
									</h4>

									{itinerary.description && (
										<p className="mt-2 text-muted-foreground text-sm leading-relaxed">
											{itinerary.description}
										</p>
									)}

									{itinerary.tripLocation && (
										<div className="mt-4 flex items-center gap-2 text-muted-foreground text-sm">
											<MapPin className="h-4 w-4 shrink-0" />
											<span>
												{itinerary.tripLocation.name}
												{itinerary.tripLocation.location.city &&
													` · ${itinerary.tripLocation.location.city}`}
											</span>
										</div>
									)}

									{/* Map placeholder */}
									<div className="mt-4 overflow-hidden rounded-3xl border border-border/50 bg-muted/30">
										<div className="flex h-40 items-center justify-center text-muted-foreground text-sm">
											Map Preview
										</div>
									</div>
								</div>
							</div>
						))}
					</div>
				</div>
			) : (
				<div className="py-6 text-muted-foreground text-sm">
					No activities planned for this day.
				</div>
			),
		};
	});

	return (
		<section className="mx-auto w-full">
			<div className="mb-8">
				<p className="text-muted-foreground text-sm">Trip itinerary</p>

				<h2 className="mt-1 font-semibold text-2xl tracking-tight lg:text-3xl">
					{data.numberOfDays} Day
					{data.numberOfDays > 1 ? "s" : ""}
				</h2>
			</div>

			<BouncyAccordion
				items={accordionItems}
				defaultValue={data.programs[0]?.id}
			/>
		</section>
	);
}
