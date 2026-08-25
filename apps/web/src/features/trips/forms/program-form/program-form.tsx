import { useMemo } from "react";
import { trpc, queryClient } from "@/utils/trpc";
import type { ITripInitialData, MeetingPoint } from "../../type";
import { useQuery } from "@tanstack/react-query";
import { useStore } from "@tanstack/react-form";
import { useUpsertProgram } from "./hooks/use-upsert-program";
import { useUpsertItinerary } from "./hooks/use-upsert-itinerary";
import { useDeleteItinerary } from "./hooks/use-delete-itinerary";
import { useForm } from "./hooks/use-form";
import { useFormMutation } from "./hooks/use-mutation";
import { DayProgram } from "./components/day-program";
import StepperAction from "../stepper-action";
import { useStepper } from "../stepper";
import { Skeleton } from "@/components/ui/skeleton";

// Hoisted static defaults (vercel: 5.5, 6.3)
const EMPTY_PROGRAMS: any[] = [];
const EMPTY_LOCATIONS: MeetingPoint[] = [];

interface ProgramDay {
  id: string;
  dayNumber: number;
  title: string;
  itineraries: any[];
}

export function ProgramForm({ initialData }: ITripInitialData) {
  const numberOfDays = Math.max(1, initialData.numberOfDays || 1);

  const { data: programs = EMPTY_PROGRAMS, isLoading: isLoadingPrograms } =
    useQuery(
      trpc.tripProgram.getByTripId.queryOptions({ tripId: initialData.id }),
    );

  const { data: tripData } = useQuery(
    trpc.trip.getByTripId.queryOptions({ id: initialData.id }, { initialData }),
  );

  if (isLoadingPrograms) {
    return (
      <div className="space-y-4">
        {Array.from({ length: numberOfDays }, (_, i) => i + 1).map((day) => (
          <Skeleton key={day} className="h-48 w-full rounded-2xl" />
        ))}
      </div>
    );
  }

  return (
    <ProgramFormContent
      initialData={initialData}
      numberOfDays={numberOfDays}
      programs={programs as ProgramDay[]}
      tripData={tripData}
    />
  );
}

function ProgramFormContent({
  initialData,
  numberOfDays,
  programs,
  tripData,
}: ITripInitialData & {
  numberOfDays: number;
  programs: ProgramDay[];
  tripData: ITripInitialData["initialData"] | null | undefined;
}) {
  const stepper = useStepper();

  const { upsertProgram } = useUpsertProgram(initialData.id);
  const { upsertItinerary, isPending: isUpsertingItinerary } =
    useUpsertItinerary(initialData.id);
  const { deleteItinerary, isDeletingId: deletingItineraryId } =
    useDeleteItinerary(initialData.id);

  const dayDefaults = useMemo(
    () =>
      Array.from({ length: numberOfDays }, (_, i) => {
        const dayNumber = i + 1;
        const program = programs.find((p) => p.dayNumber === dayNumber);
        return {
          dayNumber,
          title: program?.title ?? "",
          programId: program?.id ?? null,
        };
      }),
    [programs, numberOfDays],
  );

  const { submit, isPending } = useFormMutation(initialData.id, {
    onSuccess: () => stepper.next(),
  });

  const { form } = useForm({
    days: dayDefaults,
    onSubmit: (values) => submit(values),
  });

  // Build index Map in single pass — O(n) once, O(1) lookups after (vercel: 7.2, 7.6, 7.13)
  const programByDay = useMemo(() => {
    const map = new Map<number, ProgramDay>();
    for (const p of programs) map.set(p.dayNumber, p);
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

  // Ensures a program exists before upserting a segment for the given day — stable across renders
  const handleUpsertItinerary = useMemo(
    () =>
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
        dayTitle?: string,
      ) => {
        const activeProgramDataForDay = programByDay.get(dayNumber);
        if (activeProgramDataForDay) {
          return upsertItinerary(data);
        }
        let programId = data.programId;
        if (!programId) {
          const existingTitle = programByDay.get(dayNumber)?.title;
          const titleToUse =
            (dayTitle ?? existingTitle ?? "").trim() || `Day ${dayNumber}`;

          await upsertProgram({
            tripId: initialData.id,
            dayNumber,
            title: titleToUse,
          });

          const fresh = await queryClient.ensureQueryData(
            trpc.tripProgram.getByTripId.queryOptions({
              tripId: initialData.id,
            }),
          );
          const created = fresh.find((p) => p.dayNumber === dayNumber);
          if (created) programId = created.id;
          if (!programId) return;
        }
        return upsertItinerary({ ...data, programId });
      },
    [programByDay, upsertProgram, upsertItinerary, initialData.id],
  );

  // Derived stats — simple primitives, no memo needed (vercel: 5.3 avoid memo for primitives)
  const completedDays = programs.length;
  const days = useMemo(
    () => Array.from({ length: numberOfDays }, (_, i) => i + 1),
    [numberOfDays],
  );

  const [isDefaultValue] = useStore(form.store, (state) => [
    state.isDefaultValue,
  ]);

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        form.handleSubmit();
      }}
      className="space-y-4 sm:space-y-5"
    >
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
          return (
            <form.AppField key={day} name={`days[${day - 1}].title`}>
              {(field) => (
                <DayProgram
                  program={programForDay as any}
                  dayNumber={day}
                  tripId={initialData.id}
                  startingLocation={startingLocationName}
                  tripLocations={allTripLocations as any}
                  titleValue={field.state.value}
                  titleField={
                    <field.TextField
                      label="Title"
                      description="Give this day a short name travellers will see."
                      placeholder={`e.g., Day ${day} — Arrival & Welcome`}
                      style="normal"
                    />
                  }
                  onUpsertItinerary={(data, dayTitle) =>
                    handleUpsertItinerary(day, data, dayTitle)
                  }
                  onDeleteItinerary={deleteItinerary}
                  isUpsertingItinerary={isUpsertingItinerary}
                  deletingItineraryId={deletingItineraryId}
                />
              )}
            </form.AppField>
          );
        })}
      </div>

      <StepperAction
        pending={isPending}
        changed={!isDefaultValue}
        isNew={!initialData.id}
      />
    </form>
  );
}
