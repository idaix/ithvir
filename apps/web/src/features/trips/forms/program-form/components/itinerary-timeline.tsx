import { memo, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { PlusIcon, TrashIcon, Edit2Icon, ClockIcon } from "lucide-react";
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogCancel,
  AlertDialogAction,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import {
  Timeline,
  TimelineItem,
  TimelineHeader,
  TimelineTitle,
  TimelineContent,
  TimelineDate,
  TimelineIndicator,
  TimelineSeparator,
} from "@/components/ui/timeline";
import { ButtonGroup } from "@/components/ui/button-group";

export type ItinerarySegment = {
  id: string;
  title?: string | null;
  description?: string | null;
  time?: string | Date | null;
  order: number;
  tripLocation: {
    id: string;
    name: string;
    location: {
      city: string | null;
    };
  };
};

interface ItineraryTimelineProps {
  dayNumber: number;
  startingLocation: string | null;
  segments: ItinerarySegment[];
  onAddSegment: () => void;
  onEditSegment: (segment: ItinerarySegment) => void;
  onDeleteSegment: (id: string) => void;
  deletingId: string | null;
}

const STARTING_FALLBACK =
  "No meeting point set — add one in the Meeting & pickup step.";

export const ItineraryTimeline = memo(function ItineraryTimeline({
  dayNumber,
  startingLocation,
  segments,
  onAddSegment,
  onEditSegment,
  onDeleteSegment,
  deletingId,
}: ItineraryTimelineProps) {
  const hasSegments = segments.length > 0;
  // All items should appear as completed so the separator is primary
  const activeStep = hasSegments ? segments.length + 1 : 1;

  const isFirstDay = dayNumber === 1;
  const startTitle = isFirstDay
    ? "Starting point"
    : `Start of Day ${dayNumber}`;
  const startContent = isFirstDay && (startingLocation ?? STARTING_FALLBACK);

  return (
    <div className="space-y-4">
      <Timeline defaultValue={activeStep} className="w-full">
        {/* Starting point — only Day 1 is tied to the declared meeting point */}
        <TimelineItem
          step={1}
          className="group-data-[orientation=vertical]/timeline:ms-8"
        >
          <TimelineHeader>
            <TimelineSeparator />
            <TimelineIndicator />
            <TimelineTitle className="text-sm font-medium">
              {startTitle}
            </TimelineTitle>
          </TimelineHeader>
          <TimelineContent className="text-xs leading-relaxed">
            {startContent}
          </TimelineContent>
        </TimelineItem>

        {/* Segments */}
        {segments.map((segment, index) => (
          <SegmentTimelineItem
            key={segment.id}
            segment={segment}
            index={index}
            step={index - 1}
            onEdit={onEditSegment}
            onDelete={onDeleteSegment}
            isDeleting={deletingId === segment.id}
          />
        ))}

        {/* Empty placeholder as a timeline item — removed extra decorative end marker */}
        {!hasSegments && (
          <TimelineItem step={3}>
            <TimelineHeader>
              <TimelineSeparator />
              <TimelineIndicator />
              <TimelineTitle>No activities added yet.</TimelineTitle>
            </TimelineHeader>
            <TimelineContent>
              Add your first activity for this day.
            </TimelineContent>
          </TimelineItem>
        )}
      </Timeline>

      <Button variant="outline" size="sm" onClick={onAddSegment}>
        <PlusIcon className="size-3.5 mr-1.5" />
        Add Activity
      </Button>
    </div>
  );
});

const SegmentTimelineItem = memo(function SegmentTimelineItem({
  segment,
  index,
  step,
  onEdit,
  onDelete,
  isDeleting,
}: {
  segment: ItinerarySegment;
  index: number;
  step: number;
  onEdit: (s: ItinerarySegment) => void;
  onDelete: (id: string) => void;
  isDeleting: boolean;
}) {
  const handleEdit = useCallback(() => onEdit(segment), [onEdit, segment]);
  const handleDelete = useCallback(
    () => onDelete(segment.id),
    [onDelete, segment.id],
  );

  const description = segment.description || "Untitled segment";
  const cityName = segment.tripLocation.name;
  const timeLabel = segment.time ? formatTime(segment.time) : null;

  return (
    <TimelineItem step={step}>
      <TimelineHeader>
        {timeLabel ? (
          <TimelineDate className="mb-0 flex items-center gap-1 font-normal">
            <ClockIcon className="size-3 shrink-0" />
            {timeLabel}
          </TimelineDate>
        ) : null}
        <TimelineTitle>{description}</TimelineTitle>
        <span className="text-xs text-muted-foreground">📍 {cityName}</span>
      </TimelineHeader>

      <TimelineIndicator />
      <TimelineSeparator />

      <TimelineContent>
        <div className="flex gap-1 pt-1">
          <ButtonGroup>
            <Button
              variant="outline"
              size="sm"
              onClick={handleEdit}
              disabled={isDeleting}
              aria-label={`Edit segment ${description}`}
            >
              <Edit2Icon className="size-3.5" />
              Edit
            </Button>

            <AlertDialog>
              <AlertDialogTrigger
                render={
                  <Button
                    variant="destructive-outline"
                    size="sm"
                    disabled={isDeleting}
                    aria-label={`Delete segment ${description}`}
                  >
                    <TrashIcon className="size-3.5" />
                    Remove
                  </Button>
                }
              />
              <AlertDialogContent size="sm">
                <AlertDialogHeader>
                  <AlertDialogTitle>Delete segment?</AlertDialogTitle>
                  <AlertDialogDescription>
                    This will remove &quot;{description}&quot; from the
                    timeline. This cannot be undone.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction
                    variant="destructive"
                    onClick={handleDelete}
                  >
                    Yes, Remove
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </ButtonGroup>
        </div>
      </TimelineContent>
    </TimelineItem>
  );
});

function formatTime(time: string | Date | null): string {
  if (!time) return "";
  const date = typeof time === "string" ? new Date(time) : time;
  return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}
