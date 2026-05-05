import { useState, useEffect } from "react";
import { Dialog } from "@/components/ui/dialog";
import { FormDialog } from "@/components/form-dialog";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import {
  DialogPopup,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogPanel,
  DialogFooter,
  DialogClose,
} from "@/components/ui/dialog";
import type { MeetingPoint } from "../../../type";
import type { ItinerarySegment } from "./itinerary-timeline";
import { MapPinIcon, CheckIcon } from "lucide-react";

interface ItinerarySegmentFormProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  tripLocations: MeetingPoint[];
  editingSegment: ItinerarySegment | null;
  onSubmit: (data: {
    id?: string;
    programId: string;
    title?: string;
    description?: string;
    time?: Date;
    locationId: string;
    order?: number;
  }) => Promise<any>;
  isPending: boolean;
  programId: string;
}

export function ItinerarySegmentForm({
  open,
  onOpenChange,
  tripLocations,
  editingSegment,
  onSubmit,
  isPending,
  programId,
}: ItinerarySegmentFormProps) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [time, setTime] = useState("");
  const [locationId, setLocationId] = useState("");

  // Reset form when dialog opens or editingSegment changes
  useEffect(() => {
    if (open) {
      if (editingSegment) {
        setTitle(editingSegment.title || "");
        setDescription(editingSegment.description || "");
        setTime(editingSegment.time ? formatTimeForInput(editingSegment.time) : "");
        setLocationId(editingSegment.tripLocation.id);
      } else {
        setTitle("");
        setDescription("");
        setTime("");
        setLocationId(tripLocations[0]?.id || "");
      }
    }
  }, [open, editingSegment, tripLocations]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!locationId) return;

    await onSubmit({
      id: editingSegment?.id,
      programId,
      title: title || undefined,
      description: description || undefined,
      time: time ? parseTimeToDate(time) : undefined,
      locationId,
      order: editingSegment?.order,
    });

    onOpenChange(false);
  };

  const canSubmit = !!locationId && !isPending;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogPopup>
        <DialogHeader>
          <DialogTitle>
            {editingSegment ? "Edit segment" : "Add itinerary segment"}
          </DialogTitle>
          <DialogDescription>
            Describe what happens at this point in the day.
          </DialogDescription>
        </DialogHeader>

        <DialogPanel scrollFade className="grid gap-4 overflow-y-auto">
          <form
            id="itinerary-segment-form"
            onSubmit={handleSubmit}
            className="grid gap-5"
          >
            {/* Title */}
            <div className="grid gap-2">
              <label htmlFor="segment-title" className="text-sm font-medium">
                Title
              </label>
              <Input
                id="segment-title"
                type="text"
                placeholder="e.g., Lunch at the harbor"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                autoComplete="off"
              />
            </div>

            {/* Description */}
            <div className="grid gap-2">
              <label htmlFor="segment-description" className="text-sm font-medium">
                Description
              </label>
              <textarea
                id="segment-description"
                placeholder="Describe what customers will experience..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={3}
                className="flex min-h-[80px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
              />
            </div>

            {/* Time */}
            <div className="grid gap-2">
              <label htmlFor="segment-time" className="text-sm font-medium">
                Time
              </label>
              <Input
                id="segment-time"
                type="time"
                step="60"
                value={time}
                onChange={(e) => setTime(e.target.value)}
                className="bg-background appearance-none [&::-webkit-calendar-picker-indicator]:hidden [&::-webkit-calendar-picker-indicator]:appearance-none"
              />
            </div>

            {/* Trip Location selector */}
            <div className="grid gap-2">
              <label className="text-sm font-medium">Location</label>
              {tripLocations.length === 0 ? (
                <p className="text-xs text-muted-foreground bg-muted/50 rounded-lg p-3">
                  No locations available. Add locations in the "Locations" step first.
                </p>
              ) : (
                <div className="grid gap-2 max-h-[200px] overflow-y-auto">
                  {tripLocations.map((loc) => (
                    <button
                      key={loc.id}
                      type="button"
                      onClick={() => setLocationId(loc.id)}
                      className={`flex items-center gap-3 rounded-lg border p-3 text-left text-sm transition-all hover:border-primary/50 hover:bg-primary/5 ${
                        locationId === loc.id
                          ? "border-primary bg-primary/5 ring-1 ring-primary/20"
                          : "border-border"
                      }`}
                    >
                      <MapPinIcon className={`h-4 w-4 shrink-0 ${
                        locationId === loc.id ? "text-primary" : "text-muted-foreground"
                      }`} />
                      <div className="flex-1 min-w-0">
                        <p className="font-medium truncate">{loc.name}</p>
                        {loc.location?.city && (
                          <p className="text-xs text-muted-foreground truncate">
                            {loc.location.city}
                          </p>
                        )}
                      </div>
                      {locationId === loc.id && (
                        <CheckIcon className="h-4 w-4 text-primary shrink-0" />
                      )}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </form>
        </DialogPanel>

        <DialogFooter variant="bare">
          <DialogClose
            className="flex-1"
            render={
              <Button variant="ghost" type="button">
                Cancel
              </Button>
            }
          />
          <Button
            form="itinerary-segment-form"
            className="flex-1"
            type="submit"
            variant="outline"
            disabled={!canSubmit}
          >
            {isPending ? <Spinner className="w-4 h-4" /> : "Save segment"}
          </Button>
        </DialogFooter>
      </DialogPopup>
    </Dialog>
  );
}

function formatTimeForInput(time: string | Date): string {
  const date = typeof time === "string" ? new Date(time) : time;
  const h = date.getHours().toString().padStart(2, "0");
  const m = date.getMinutes().toString().padStart(2, "0");
  return `${h}:${m}`;
}

function parseTimeToDate(timeStr: string): Date {
  const [hours, minutes] = timeStr.split(":").map(Number);
  const date = new Date();
  date.setHours(hours, minutes, 0, 0);
  return date;
}
