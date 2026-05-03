import { useState } from "react";
import { Input } from "@/components/ui/input";
import { ItineraryTimeline, type ItinerarySegment } from "./itinerary-timeline";
import { ItinerarySegmentForm } from "./itinerary-segment-form";
import type { MeetingPoint } from "../../../type";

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
  onTitleChange: (title: string) => void;
  onTitleBlur: (title: string) => void;
  titleValue: string;
  // Itinerary operations
  onUpsertItinerary: (data: any) => Promise<any>;
  onDeleteItinerary: (id: string) => void;
  isUpsertingItinerary: boolean;
  deletingItineraryId: string | null;
}

export function DayProgram({
  program,
  dayNumber,
  tripId,
  startingLocation,
  tripLocations,
  onTitleChange,
  onTitleBlur,
  titleValue,
  onUpsertItinerary,
  onDeleteItinerary,
  isUpsertingItinerary,
  deletingItineraryId,
}: DayProgramProps) {
  const [segmentDialogOpen, setSegmentDialogOpen] = useState(false);
  const [editingSegment, setEditingSegment] = useState<ItinerarySegment | null>(null);

  const handleAddSegment = () => {
    setEditingSegment(null);
    setSegmentDialogOpen(true);
  };

  const handleEditSegment = (segment: ItinerarySegment) => {
    setEditingSegment(segment);
    setSegmentDialogOpen(true);
  };

  return (
    <div className="space-y-6">
      {/* Day title input */}
      <div className="space-y-2">
        <label
          htmlFor={`day-title-${dayNumber}`}
          className="text-sm font-semibold tracking-tight"
        >
          Day title
        </label>
        <Input
          id={`day-title-${dayNumber}`}
          type="text"
          placeholder={`e.g., Day ${dayNumber} — Arrival & Welcome`}
          value={titleValue}
          onChange={(e) => onTitleChange(e.target.value)}
          onBlur={(e) => onTitleBlur(e.target.value)}
          autoComplete="off"
          className="text-base"
        />
      </div>

      {/* Itinerary section */}
      <div className="space-y-4">
        <div className="space-y-1">
          <h3 className="text-sm font-semibold tracking-tight">Itinerary</h3>
          <p className="text-xs text-muted-foreground">
            Create a timeline of what customers can expect on this day. Add each
            key activity as a separate segment.
          </p>
        </div>

        <div className="rounded-xl border bg-card/50 p-5">
          <ItineraryTimeline
            startingLocation={startingLocation}
            segments={program?.itineraries || []}
            onAddSegment={handleAddSegment}
            onEditSegment={handleEditSegment}
            onDeleteSegment={onDeleteItinerary}
            deletingId={deletingItineraryId}
          />
        </div>
      </div>

      {/* Segment form dialog */}
      {program && (
        <ItinerarySegmentForm
          open={segmentDialogOpen}
          onOpenChange={setSegmentDialogOpen}
          tripLocations={tripLocations}
          editingSegment={editingSegment}
          onSubmit={onUpsertItinerary}
          isPending={isUpsertingItinerary}
          programId={program.id}
        />
      )}
    </div>
  );
}
