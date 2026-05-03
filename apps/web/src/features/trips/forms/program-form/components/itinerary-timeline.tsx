import { Button } from "@/components/ui/button";
import {
  MapPinIcon,
  PlusIcon,
  TrashIcon,
  Edit2Icon,
  ClockIcon,
  FlagIcon,
} from "lucide-react";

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

export function ItineraryTimeline({
  startingLocation,
  segments,
  onAddSegment,
  onEditSegment,
  onDeleteSegment,
  deletingId,
}: ItineraryTimelineProps) {
  return (
    <div className="relative">
      {/* Timeline vertical line */}
      <div className="absolute left-[15px] top-0 bottom-0 w-[2px] bg-gradient-to-b from-primary/60 via-primary/30 to-muted-foreground/20" />

      {/* Starting location */}
      <div className="relative flex items-start gap-4 pb-6">
        <div className="relative z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-sm">
          <MapPinIcon className="h-4 w-4" />
        </div>
        <div className="flex-1 pt-0.5">
          <p className="text-sm font-semibold text-foreground">
            Starting location
          </p>
          <p className="text-xs text-muted-foreground mt-0.5">
            {startingLocation ?? "No meeting point set — add one in the Meeting & pickup step."}
          </p>
        </div>
      </div>

      {/* Itinerary segments */}
      {segments.map((segment, index) => (
        <div key={segment.id} className="relative flex items-start gap-4 pb-6 group">
          <div className="relative z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2 border-primary/40 bg-card text-primary shadow-sm transition-colors group-hover:border-primary group-hover:bg-primary/10">
            <span className="text-xs font-bold">{index + 1}</span>
          </div>
          <div className="flex-1 rounded-xl border bg-card p-4 transition-all group-hover:border-primary/30 group-hover:shadow-sm">
            <div className="flex items-start justify-between gap-2">
              <div className="space-y-1.5 min-w-0 flex-1">
                <h4 className="text-sm font-semibold leading-tight">
                  {segment.title || "Untitled segment"}
                </h4>
                <div className="flex items-center gap-3 text-xs text-muted-foreground">
                  {segment.time && (
                    <span className="flex items-center gap-1">
                      <ClockIcon className="h-3 w-3" />
                      {formatTime(segment.time)}
                    </span>
                  )}
                  <span className="flex items-center gap-1">
                    <MapPinIcon className="h-3 w-3" />
                    {segment.tripLocation.name}
                  </span>
                </div>
                {segment.description && (
                  <p className="text-xs text-muted-foreground/80 line-clamp-2 mt-1">
                    {segment.description}
                  </p>
                )}
              </div>
              <div className="flex shrink-0 gap-1">
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-7 w-7"
                  onClick={() => onEditSegment(segment)}
                  disabled={deletingId === segment.id}
                >
                  <Edit2Icon className="h-3.5 w-3.5 text-muted-foreground hover:text-primary" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-7 w-7"
                  onClick={() => onDeleteSegment(segment.id)}
                  disabled={deletingId === segment.id}
                >
                  <TrashIcon className="h-3.5 w-3.5 text-muted-foreground hover:text-destructive" />
                </Button>
              </div>
            </div>
          </div>
        </div>
      ))}

      {/* Add segment button */}
      <div className="relative flex items-start gap-4 pb-6">
        <div className="relative z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2 border-dashed border-muted-foreground/30 bg-card">
          <PlusIcon className="h-4 w-4 text-muted-foreground/50" />
        </div>
        <div className="flex-1 pt-0.5">
          <Button
            variant="outline"
            size="sm"
            className="border-dashed text-muted-foreground hover:text-foreground"
            onClick={onAddSegment}
          >
            <PlusIcon className="h-3.5 w-3.5 mr-1.5" />
            Add itinerary segment
          </Button>
        </div>
      </div>

      {/* End of trip marker */}
      <div className="relative flex items-start gap-4">
        <div className="relative z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-muted-foreground/20 text-muted-foreground">
          <FlagIcon className="h-4 w-4" />
        </div>
        <div className="flex-1 pt-0.5">
          <p className="text-sm font-semibold text-muted-foreground">
            End of trip
          </p>
        </div>
      </div>
    </div>
  );
}

function formatTime(time: string | Date | null): string {
  if (!time) return "";
  const date = typeof time === "string" ? new Date(time) : time;
  return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}
