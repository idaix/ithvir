import { useState, useCallback, useMemo } from "react";
import { trpc, queryClient } from "@/utils/trpc";
import type { ITripInitialData } from "../../type";
import { useQuery } from "@tanstack/react-query";
import { useUpsertProgram } from "./hooks/use-upsert-program";
import { useUpsertItinerary } from "./hooks/use-upsert-itinerary";
import { useDeleteItinerary } from "./hooks/use-delete-itinerary";
import { DayProgram } from "./components/day-program";
import StepperAction from "../stepper-action";
import { Skeleton } from "@/components/ui/skeleton";

// Hoisted defaults to avoid recreating [] on every render (vercel: rerender-memo-with-default-value)
const EMPTY_PROGRAMS: any[] = [];

export function ProgramForm({ initialData }: ITripInitialData) {
  const numberOfDays = Math.max(1, initialData.numberOfDays || 1);

  const [dayTitles, setDayTitles] = useState<Record<number, string>>({});

  const { data: programs = EMPTY_PROGRAMS, isLoading: isLoadingPrograms } =
    useQuery(
      trpc.tripProgram.getByTripId.queryOptions({ tripId: initialData.id }),
    );

  const { data: tripData } = useQuery(
    trpc.trip.getByTripId.queryOptions({ id: initialData.id }, { initialData }),
  );

  const { upsertProgram, isPending: isUpsertingProgram } = useUpsertProgram(
    initialData.id,
  );
  const { upsertItinerary, isPending: isUpsertingItinerary } =
    useUpsertItinerary(initialData.id);
  const { deleteItinerary, isDeletingId: deletingItineraryId } =
    useDeleteItinerary(initialData.id);

  // Build index Map in single pass — O(n) once, O(1) lookups after (vercel: 7.2, 7.6, 7.13)
  const programByDay = useMemo(() => {
    const map = new Map<number, (typeof programs)[number]>();
    for (let i = 0; i < programs.length; i++) {
      const p = programs[i];
      map.set(p.dayNumber, p);
    }
    return map;
  }, [programs]);

  // Memoized derived values with narrow deps (vercel: 5.7, 5.9)
  const startingLocationName = useMemo(() => {
    const meetingPoints = tripData?.locations?.MEETING_POINT;
    if (!meetingPoints || meetingPoints.length === 0) return null;
    return meetingPoints.map((mp) => mp.name).join(", ");
  }, [tripData]);

  const allTripLocations = useMemo(() => {
    const locs = tripData?.locations;
    if (!locs) return EMPTY_LOCATIONS;
    return [
      ...(locs.MEETING_POINT ?? EMPTY_LOCATIONS),
      ...(locs.DESTINATION ?? EMPTY_LOCATIONS),
      ...(locs.DROP_OFF_POINT ?? EMPTY_LOCATIONS),
    ];
  }, [tripData]);

  // Per-day callbacks — take dayNumber explicitly so we can render all cards at once
  const handleTitleChange = useCallback(
    (dayNumber: number, title: string) => {
      setDayTitles((prev) => ({ ...prev, [dayNumber]: title }));
    },
    [],
  );

  const handleTitleBlur = useCallback(
    async (dayNumber: number, title: string) => {
      const trimmed = title.trim();
      if (!trimmed) return;
      const existing = programByDay.get(dayNumber);
      if (existing && existing.title === trimmed) return;
      await upsertProgram({
        tripId: initialData.id,
        dayNumber,
        title: trimmed,
      });
    },
    [programByDay, upsertProgram, initialData.id],
  );

  // Ensures a program exists before upserting a segment for the given day — stable across renders
  const handleUpsertItinerary = useCallback(
    async (
      dayNumber: number,
      data: {
        id?: string;
        programId: string;
        title?: string;
        description?: string;
        time?: Date;
        locationId: string;
        order?: number;
      },
    ) => {
      const activeProgramDataForDay = programByDay.get(dayNumber);
      if (activeProgramDataForDay) {
        return upsertItinerary(data);
      }
      let programId = data.programId;
      if (!programId) {
        const localTitle = dayTitles[dayNumber];
        const existingTitle = programByDay.get(dayNumber)?.title;
        const titleToUse = (localTitle ?? existingTitle ?? "").trim() || `Day ${dayNumber}`;

        await upsertProgram({
          tripId: initialData.id,
          dayNumber,
          title: titleToUse,
        });

        const fresh = await queryClient.ensureQueryData(
          trpc.tripProgram.getByTripId.queryOptions({ tripId: initialData.id }),
        );
        let created: (typeof fresh)[number] | undefined;
        for (let i = 0; i < fresh.length; i++) {
          if (fresh[i].dayNumber === dayNumber) {
            created = fresh[i];
            break;
          }
        }
        if (created) programId = created.id;
        if (!programId) return;
      }
      return upsertItinerary({ ...data, programId });
    },
    [dayTitles, programByDay, upsertProgram, upsertItinerary, initialData.id],
  );

  // Derived stats — simple primitives, no memo needed (vercel: 5.3 avoid memo for primitives)
  const completedDays = programs.length;
  const days = useMemo(
    () => Array.from({ length: numberOfDays }, (_, i) => i + 1),
    [numberOfDays],
  );

  if (isLoadingPrograms) {
    return (
      <div className="space-y-4">
        {Array.from({ length: numberOfDays }).map((_, i) => (
          <Skeleton key={i} className="h-48 w-full rounded-2xl" />
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-4 sm:space-y-5">
      {numberOfDays > 1 && (
        <p className="text-xs text-muted-foreground">
          {completedDays === 0
            ? "No days configured yet — start with Day 1."
            : completedDays === numberOfDays
              ? `All ${numberOfDays} days have content.`
              : `${completedDays} of ${numberOfDays} days have content.`}
        </p>
      )}

      <div className="space-y-4">
        {days.map((day) => {
          const programForDay = programByDay.get(day);
          const titleValue =
            dayTitles[day] !== undefined ? dayTitles[day] : programForDay?.title || "";
          return (
            <DayProgram
              key={day}
              program={programForDay as any}
              dayNumber={day}
              tripId={initialData.id}
              startingLocation={startingLocationName}
              tripLocations={allTripLocations as any}
              onTitleChange={handleTitleChange}
              onTitleBlur={handleTitleBlur}
              titleValue={titleValue}
              onUpsertItinerary={handleUpsertItinerary}
              onDeleteItinerary={deleteItinerary}
              isUpsertingItinerary={isUpsertingItinerary}
              deletingItineraryId={deletingItineraryId}
              isSavingTitle={isUpsertingProgram}
            />
          );
        })}
      </div>

      <StepperAction pending={false} changed={false} isNew={false} />
    </div>
  );
}

// Hoisted static defaults (vercel: 5.5, 6.3)
const EMPTY_LOCATIONS: any[] = [];
