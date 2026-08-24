import { useState, useCallback, memo } from "react";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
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
  onTitleChange: (dayNumber: number, title: string) => void;
  onTitleBlur: (dayNumber: number, title: string) => void;
  titleValue: string;
  onUpsertItinerary: (dayNumber: number, data: any) => Promise<any>;
  onDeleteItinerary: (id: string) => void;
  isUpsertingItinerary: boolean;
  deletingItineraryId: string | null;
  isSavingTitle?: boolean;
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
  onTitleChange,
  onTitleBlur,
  titleValue,
  onUpsertItinerary,
  onDeleteItinerary,
  isUpsertingItinerary,
  deletingItineraryId,
  isSavingTitle = false,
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

  const handleTitleChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      onTitleChange(dayNumber, e.target.value);
    },
    [onTitleChange, dayNumber],
  );

  const handleTitleBlur = useCallback(
    (e: React.FocusEvent<HTMLInputElement>) => {
      onTitleBlur(dayNumber, e.target.value);
    },
    [onTitleBlur, dayNumber],
  );

  const handleUpsertForDay = useCallback(
    (data: any) => onUpsertItinerary(dayNumber, data),
    [onUpsertItinerary, dayNumber],
  );

  return (
    <>
      <Card className="w-full sm:w-xl md:w-2xl">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            Day {dayNumber}
            {isSavingTitle && (
              <span className="inline-flex items-center gap-1 text-xs font-normal text-muted-foreground">
                <Spinner className="size-3" />
                Saving…
              </span>
            )}
          </CardTitle>
          <CardDescription className="sr-only">
            Day {dayNumber} details
          </CardDescription>
          <div className="pt-2">
            <label
              htmlFor={`day-title-${dayNumber}`}
              className="text-sm font-medium tracking-tight sr-only"
            >
              Day {dayNumber} title
            </label>
            <Input
              id={`day-title-${dayNumber}`}
              type="text"
              placeholder={`e.g., Day ${dayNumber} — Arrival & Welcome`}
              value={titleValue}
              onChange={handleTitleChange}
              onBlur={handleTitleBlur}
              autoComplete="off"
              className="text-base sm:text-sm"
              aria-describedby={`day-title-hint-${dayNumber}`}
            />
            <p
              id={`day-title-hint-${dayNumber}`}
              className="text-xs text-muted-foreground mt-1.5"
            >
              Give this day a short name travellers will see.
            </p>
          </div>
        </CardHeader>

        <CardContent className="space-y-3">
          <div className="space-y-1">
            <h3 className="text-sm font-semibold tracking-tight">
              {ITINERARY_TITLE}
            </h3>
            <p className="text-xs text-muted-foreground">
              {ITINERARY_DESCRIPTION}
            </p>
          </div>

          <ItineraryTimeline
            startingLocation={startingLocation}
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
