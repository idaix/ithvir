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

  return (
    <div className="space-y-4">
      <Timeline defaultValue={activeStep} className="w-full">
        {/* Starting point */}
        <TimelineItem
          step={1}
          className="group-data-[orientation=vertical]/timeline:ms-8"
        >
          <TimelineHeader>
            <TimelineSeparator />
            <TimelineIndicator />
            <TimelineTitle className="text-sm font-medium">
              Starting point
            </TimelineTitle>
          </TimelineHeader>
          <TimelineContent className="text-xs leading-relaxed">
            {startingLocation ?? STARTING_FALLBACK}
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
              <TimelineTitle>No segments yet</TimelineTitle>
            </TimelineHeader>
            <TimelineContent>
              Add your first activity for this day.
            </TimelineContent>
          </TimelineItem>
        )}
      </Timeline>

      <Button variant="outline" size="sm" onClick={onAddSegment}>
        <PlusIcon className="size-3.5 mr-1.5" />
        Add itinerary segment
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

  const title = segment.title || "Untitled segment";
  const cityName = segment.tripLocation.name;
  const timeLabel = segment.time ? formatTime(segment.time) : null;
  const description = segment.description;

  return (
    <TimelineItem step={step}>
      <TimelineHeader>
        {timeLabel ? (
          <TimelineDate className="mb-0 flex items-center gap-1 font-normal">
            <ClockIcon className="size-3 shrink-0" />
            {timeLabel}
          </TimelineDate>
        ) : null}
        <TimelineTitle>{title}</TimelineTitle>
        <span className="text-xs text-muted-foreground">📍 {cityName}</span>
      </TimelineHeader>

      <TimelineIndicator />
      <TimelineSeparator />

      <TimelineContent>
        {description && <p>{description}</p>}

        <div className="mt-3 flex gap-1">
          <ButtonGroup>
            <Button
              variant="outline"
              size="sm"
              onClick={handleEdit}
              disabled={isDeleting}
              aria-label={`Edit segment ${title}`}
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
                    aria-label={`Delete segment ${title}`}
                  >
                    <TrashIcon className="size-3.5" />
                    Delete
                  </Button>
                }
              />
              <AlertDialogContent size="sm">
                <AlertDialogHeader>
                  <AlertDialogTitle>Delete segment?</AlertDialogTitle>
                  <AlertDialogDescription>
                    This will remove &quot;{title}&quot; from the timeline. This
                    cannot be undone.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction
                    variant="destructive"
                    onClick={handleDelete}
                  >
                    Delete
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
