import React, { useEffect } from "react";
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
import { useAppForm } from "../../use-trip-form";
import { useStore } from "@tanstack/react-form";
import z from "zod";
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
const ADD_TITLE = "Add activity";
const EDIT_TITLE = "Edit activity";
const DIALOG_DESC = "Specify the program details or activity for this stop.";

const segmentSchema = z.object({
  description: z.string(),
  time: z.string(),
  locationId: z.string().min(1, "Please select a location"),
});

export function ItinerarySegmentForm({
  open,
  onOpenChange,
  tripLocations,
  editingSegment,
  onSubmit,
  isPending,
  programId,
}: ItinerarySegmentFormProps) {
  const form = useAppForm({
    defaultValues: {
      description: "",
      time: "",
      locationId: "",
    },
    validators: {
      onSubmit: segmentSchema,
    },
    onSubmit: async ({ value }) => {
      if (isPending) return;
      await onSubmit({
        id: editingSegment?.id,
        programId,
        description: value.description || undefined,
        time: value.time ? parseTimeToDate(value.time) : undefined,
        locationId: value.locationId,
        order: editingSegment?.order,
      });
      onOpenChange(false);
    },
  });

  // Reset field values whenever the dialog opens or the edited segment changes
  useEffect(() => {
    if (!open) return;
    form.reset({
      description: editingSegment?.description ?? "",
      time: editingSegment?.time ? formatTimeForInput(editingSegment.time) : "",
      locationId: editingSegment?.tripLocation.id ?? tripLocations[0]?.id ?? "",
    });
  }, [open, editingSegment, tripLocations, form]);

  const [isSubmitting] = useStore(form.store, (state) => [state.isSubmitting]);
  const isSaving = isPending || isSubmitting;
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
            onSubmit={(e) => {
              e.preventDefault();
              e.stopPropagation();
              form.handleSubmit();
            }}
            className="grid gap-5"
          >
            {/* Description Field */}
            <form.AppField name="description">
              {(field) => (
                <div className="grid gap-2">
                  <Label
                    htmlFor="segment-description"
                    className="text-sm font-medium"
                  >
                    Activity Summary
                  </Label>
                  <Textarea
                    id="segment-description"
                    placeholder="ex: Visite guidée de la Casbah d'Alger et déjeuner traditionnel au port"
                    value={field.state.value}
                    onChange={(e) => field.handleChange(e.target.value)}
                    rows={3}
                    className="min-h-20 resize-none"
                  />
                </div>
              )}
            </form.AppField>

            {/* Time Field */}
            <form.AppField name="time">
              {(field) => (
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
                    value={field.state.value}
                    onChange={(e) => field.handleChange(e.target.value)}
                    className="bg-background appearance-none [&::-webkit-calendar-picker-indicator]:hidden [&::-webkit-calendar-picker-indicator]:appearance-none"
                  />
                </div>
              )}
            </form.AppField>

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
                <form.AppField name="locationId">
                  {(field) => (
                    <Card className="w-full p-0 overflow-hidden max-h-[min(40vh,220px)] overflow-y-auto">
                      <RadioGroup
                        value={field.state.value}
                        onValueChange={field.handleChange}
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
                              {index < tripLocations.length - 1 && (
                                <Separator />
                              )}
                            </React.Fragment>
                          ))}
                        </FieldGroup>
                      </RadioGroup>
                    </Card>
                  )}
                </form.AppField>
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
          <form.Subscribe selector={(state) => !!state.values.locationId}>
            {(hasLocation) => (
              <Button
                form="itinerary-segment-form"
                className="flex-1"
                type="submit"
                variant="default"
                disabled={!hasLocation || isSaving}
              >
                {isSaving ? (
                  <Spinner className="w-4 h-4" />
                ) : editingSegment ? (
                  "Update segment"
                ) : (
                  "Save segment"
                )}
              </Button>
            )}
          </form.Subscribe>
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
