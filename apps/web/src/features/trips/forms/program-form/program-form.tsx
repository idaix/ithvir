import { useState, useCallback } from "react";
import { trpc } from "@/utils/trpc";
import type { ITripForm } from "../../type";
import { useQuery } from "@tanstack/react-query";
import { useUpsertProgram } from "./hooks/use-upsert-program";
import { useUpsertItinerary } from "./hooks/use-upsert-itinerary";
import { useDeleteItinerary } from "./hooks/use-delete-itinerary";
import { DayProgram } from "./components/day-program";
import StepperAction from "../stepper-action";

export function ProgramForm({ initialData }: ITripForm) {
  if (!initialData) return null;

  const numberOfDays = initialData.numberOfDays || 1;
  const [activeDay, setActiveDay] = useState(1);

  // Track local title state per day for controlled input
  const [dayTitles, setDayTitles] = useState<Record<number, string>>({});

  const { data: programs = [] } = useQuery(
    trpc.tripProgram.getByTripId.queryOptions({ tripId: initialData.id }),
  );

  const { data: tripData } = useQuery(
    trpc.trip.getByTripId.queryOptions({ id: initialData.id }, { initialData }),
  );

  const { upsertProgram } = useUpsertProgram(initialData.id);
  const { upsertItinerary, isPending: isUpsertingItinerary } =
    useUpsertItinerary(initialData.id);
  const { deleteItinerary, isDeletingId: deletingItineraryId } =
    useDeleteItinerary(initialData.id);

  // Get meeting point location names for the starting location
  const meetingPoints = tripData?.locations?.MEETING_POINT ?? [];
  const startingLocationName =
    meetingPoints.length > 0
      ? meetingPoints.map((mp) => mp.name).join(", ")
      : null;

  // All trip locations (MEETING_POINT + DESTINATION + DROP_OFF_POINT) as options for itinerary segments
  const allTripLocations = [
    ...(tripData?.locations?.MEETING_POINT ?? []),
    ...(tripData?.locations?.DESTINATION ?? []),
    ...(tripData?.locations?.DROP_OFF_POINT ?? []),
  ];

  // Find program data for the active day
  const activeProgramData = programs.find((p) => p.dayNumber === activeDay);

  // Get the display title: local state takes priority, then server data
  const getTitle = useCallback(
    (dayNumber: number) => {
      if (dayTitles[dayNumber] !== undefined) return dayTitles[dayNumber];
      const program = programs.find((p) => p.dayNumber === dayNumber);
      return program?.title || "";
    },
    [dayTitles, programs],
  );

  // Handle title change (local state only)
  const handleTitleChange = (title: string) => {
    setDayTitles((prev) => ({ ...prev, [activeDay]: title }));
  };

  // Handle title blur — save to server
  const handleTitleBlur = async (title: string) => {
    if (!title.trim()) return;

    const existingProgram = programs.find((p) => p.dayNumber === activeDay);
    if (existingProgram && existingProgram.title === title.trim()) return;

    await upsertProgram({
      tripId: initialData.id,
      dayNumber: activeDay,
      title: title.trim(),
    });
  };

  return (
    <div className="space-y-6">
      {/* Day tabs */}
      <div className="flex gap-1 overflow-x-auto pb-1">
        {Array.from({ length: numberOfDays }, (_, i) => i + 1).map((day) => {
          const isActive = activeDay === day;
          const program = programs.find((p) => p.dayNumber === day);
          const hasContent = !!program;

          return (
            <button
              key={day}
              type="button"
              onClick={() => setActiveDay(day)}
              className={`
                relative flex items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-medium
                transition-all duration-200 whitespace-nowrap
                ${
                  isActive
                    ? "bg-primary text-primary-foreground shadow-sm"
                    : "bg-muted/50 text-muted-foreground hover:bg-muted hover:text-foreground"
                }
              `}
            >
              Day {day}
              {hasContent && !isActive && (
                <span className="h-1.5 w-1.5 rounded-full bg-primary/60" />
              )}
            </button>
          );
        })}
      </div>

      {/* Active day content */}
      <DayProgram
        key={activeDay}
        program={activeProgramData as any}
        dayNumber={activeDay}
        tripId={initialData.id}
        startingLocation={startingLocationName}
        tripLocations={allTripLocations as any}
        onTitleChange={handleTitleChange}
        onTitleBlur={handleTitleBlur}
        titleValue={getTitle(activeDay)}
        onUpsertItinerary={upsertItinerary}
        onDeleteItinerary={deleteItinerary}
        isUpsertingItinerary={isUpsertingItinerary}
        deletingItineraryId={deletingItineraryId}
      />

      <StepperAction pending={false} changed={false} isNew={false} />
    </div>
  );
}
