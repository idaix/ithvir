import { memo, type ReactNode, useCallback, useState } from "react";
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from "@/components/ui/card";
import type { MeetingPoint } from "../../../type";
import type { ItinerarySegmentInput } from "./itinerary-segment-form";
import { ItinerarySegmentForm } from "./itinerary-segment-form";
import { type ItinerarySegment, ItineraryTimeline } from "./itinerary-timeline";

type ProgramData = {
	id: string;
	dayNumber: number;
	title: string;
	itineraries: ItinerarySegment[];
};

interface DayProgramProps {
	program: ProgramData | undefined;
	dayNumber: number;
	tripId: string;
	startingLocation: string | null;
	tripLocations: MeetingPoint[];
	titleValue: string;
	titleField: ReactNode;
	onUpsertItinerary: (
		data: ItinerarySegmentInput,
		dayTitle?: string,
	) => Promise<unknown>;
	onDeleteItinerary: (id: string) => void;
	isUpsertingItinerary: boolean;
	deletingItineraryId: string | null;
}

const ITINERARY_TITLE = "Itinerary";
const ITINERARY_DESCRIPTION =
	"Create a timeline of what customers can expect on this day. Add each key activity as a separate segment.";

export const DayProgram = memo(function DayProgram({
	program,
	dayNumber,
	tripId: _tripId,
	startingLocation,
	tripLocations,
	titleValue,
	titleField,
	onUpsertItinerary,
	onDeleteItinerary,
	isUpsertingItinerary,
	deletingItineraryId,
}: DayProgramProps) {
	const [segmentDialogOpen, setSegmentDialogOpen] = useState(false);
	const [editingSegment, setEditingSegment] = useState<ItinerarySegment | null>(
		null,
	);

	const handleAddSegment = useCallback(() => {
		setEditingSegment(null);
		setSegmentDialogOpen(true);
	}, []);

	const handleEditSegment = useCallback((segment: ItinerarySegment) => {
		setEditingSegment(segment);
		setSegmentDialogOpen(true);
	}, []);

	const handleUpsertForDay = useCallback(
		(data: ItinerarySegmentInput) => onUpsertItinerary(data, titleValue),
		[onUpsertItinerary, titleValue],
	);

	return (
		<>
			<Card className="w-full sm:w-xl md:w-2xl">
				<CardHeader>
					<CardTitle className="flex items-center gap-2 text-base">
						Day {dayNumber}
					</CardTitle>
					<CardDescription className="sr-only">
						Day {dayNumber} details
					</CardDescription>
					<div className="pt-2">{titleField}</div>
				</CardHeader>

				<CardContent className="space-y-3">
					<div className="space-y-1">
						<h3 className="font-semibold text-sm tracking-tight">
							{ITINERARY_TITLE}
						</h3>
						<p className="text-muted-foreground text-xs">
							{ITINERARY_DESCRIPTION}
						</p>
					</div>

					<ItineraryTimeline
						dayNumber={dayNumber}
						startingLocation={dayNumber === 1 ? startingLocation : null}
						segments={program?.itineraries ?? EMPTY_ITINERARIES}
						onAddSegment={handleAddSegment}
						onEditSegment={handleEditSegment}
						onDeleteSegment={onDeleteItinerary}
						deletingId={deletingItineraryId}
					/>
				</CardContent>
			</Card>

			<ItinerarySegmentForm
				open={segmentDialogOpen}
				onOpenChange={setSegmentDialogOpen}
				tripLocations={tripLocations}
				editingSegment={editingSegment}
				onSubmit={handleUpsertForDay}
				isPending={isUpsertingItinerary}
				programId={program?.id ?? ""}
			/>
		</>
	);
});

const EMPTY_ITINERARIES: ItinerarySegment[] = [];
