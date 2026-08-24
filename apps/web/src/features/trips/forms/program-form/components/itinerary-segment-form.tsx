import React, { useState, useEffect, useCallback, useTransition } from "react";
import { Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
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
import { Card } from "@/components/ui/card";
import {
  Field,
  FieldGroup,
  FieldLabel,
  FieldTitle,
} from "@/components/ui/field";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Separator } from "@/components/ui/separator";
import type { MeetingPoint } from "../../../type";
import type { ItinerarySegment } from "./itinerary-timeline";
import { MapPinIcon } from "lucide-react";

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

// Improved UX Content Constants
const ADD_TITLE = "Add segment to itinerary";
const EDIT_TITLE = "Edit itinerary segment";
const DIALOG_DESC = "Outline an activity or stop for this part of the trip.";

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
  const [isTransitionPending, startTransition] = useTransition();

  const isSaving = isPending || isTransitionPending;

  useEffect(() => {
    if (!open) return;
    if (editingSegment) {
      setTitle(editingSegment.title || "");
      setDescription(editingSegment.description || "");
      setTime(
        editingSegment.time ? formatTimeForInput(editingSegment.time) : "",
      );
      setLocationId(editingSegment.tripLocation.id);
    } else {
      setTitle("");
      setDescription("");
      setTime("");
      const firstId = tripLocations[0]?.id || "";
      setLocationId(firstId);
    }
  }, [open, editingSegment, tripLocations]);

  const handleTitleChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      setTitle(e.target.value);
    },
    [],
  );

  const handleDescriptionChange = useCallback(
    (e: React.ChangeEvent<HTMLTextAreaElement>) => {
      setDescription(e.target.value);
    },
    [],
  );

  const handleTimeChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      setTime(e.target.value);
    },
    [],
  );

  const handleLocationSelect = useCallback((value: string) => {
    setLocationId(value);
  }, []);

  const handleSubmit = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      if (!locationId) return;
      if (isSaving) return;

      startTransition(async () => {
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
      });
    },
    [
      locationId,
      isSaving,
      onSubmit,
      editingSegment,
      programId,
      title,
      description,
      time,
      onOpenChange,
    ],
  );

  const canSubmit = !!locationId && !isSaving;
  const isEmptyLocations = tripLocations.length === 0;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogPopup>
        <DialogHeader>
          <DialogTitle>{editingSegment ? EDIT_TITLE : ADD_TITLE}</DialogTitle>
          <DialogDescription>{DIALOG_DESC}</DialogDescription>
        </DialogHeader>

        <DialogPanel scrollFade className="grid gap-4 overflow-y-auto">
          <form
            id="itinerary-segment-form"
            onSubmit={handleSubmit}
            className="grid gap-5"
          >
            {/* Title Field */}
            <div className="grid gap-2">
              <Label htmlFor="segment-title" className="text-sm font-medium">
                Activity Title{" "}
                <span className="text-muted-foreground font-normal">
                  (Optional)
                </span>
              </Label>
              <Input
                id="segment-title"
                type="text"
                placeholder="e.g., Guided Harbor Tour & Lunch"
                value={title}
                onChange={handleTitleChange}
                autoComplete="off"
              />
            </div>

            {/* Description Field */}
            <div className="grid gap-2">
              <Label
                htmlFor="segment-description"
                className="text-sm font-medium"
              >
                Description{" "}
                <span className="text-muted-foreground font-normal">
                  (Optional)
                </span>
              </Label>
              <Textarea
                id="segment-description"
                placeholder="Provide key details, tips, or what travelers should expect during this activity..."
                value={description}
                onChange={handleDescriptionChange}
                rows={3}
                className="min-h-20 resize-none"
              />
            </div>

            {/* Time Field */}
            <div className="grid gap-2">
              <Label htmlFor="segment-time" className="text-sm font-medium">
                Start Time{" "}
                <span className="text-muted-foreground font-normal">
                  (Optional)
                </span>
              </Label>
              <Input
                id="segment-time"
                type="time"
                step="60"
                value={time}
                onChange={handleTimeChange}
                className="bg-background appearance-none [&::-webkit-calendar-picker-indicator]:hidden [&::-webkit-calendar-picker-indicator]:appearance-none"
              />
            </div>

            {/* Location Selection */}
            <div className="grid gap-2">
              <div className="flex items-center justify-between">
                <Label className="text-sm font-medium">
                  Select Location <span className="text-destructive">*</span>
                </Label>
                <span className="text-xs text-muted-foreground">Required</span>
              </div>

              {isEmptyLocations ? (
                <p className="text-xs text-muted-foreground bg-muted/50 rounded-lg p-3 border border-border/50">
                  No locations found. Please add at least one location in the
                  &quot;Locations&quot; tab before creating an itinerary
                  segment.
                </p>
              ) : (
                <Card className="w-full p-0 overflow-hidden max-h-[min(40vh,220px)] overflow-y-auto">
                  <RadioGroup
                    value={locationId}
                    onValueChange={handleLocationSelect}
                  >
                    <FieldGroup className="gap-0">
                      {tripLocations.map((loc, index) => (
                        <React.Fragment key={loc.id}>
                          <Field>
                            <FieldLabel
                              htmlFor={`location-${loc.id}`}
                              className="flex items-center gap-3 px-4 py-3 cursor-pointer hover:bg-muted/50 transition-colors"
                            >
                              <RadioGroupItem
                                value={loc.id}
                                id={`location-${loc.id}`}
                              />
                              <MapPinIcon className="h-4 w-4 shrink-0 text-muted-foreground" />
                              <FieldTitle className="truncate font-medium flex-1">
                                {loc.name}
                              </FieldTitle>
                            </FieldLabel>
                          </Field>
                          {index < tripLocations.length - 1 && <Separator />}
                        </React.Fragment>
                      ))}
                    </FieldGroup>
                  </RadioGroup>
                </Card>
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
            variant="default"
            disabled={!canSubmit}
          >
            {isSaving ? (
              <Spinner className="w-4 h-4" />
            ) : editingSegment ? (
              "Update segment"
            ) : (
              "Save segment"
            )}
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
