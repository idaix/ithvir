import { X, PlusIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DialogTrigger } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import PointCard from "@/features/trips/components/point-card";
import type { MeetingPoint } from "@/features/trips/type";

interface MeetingPointListProps {
  points: MeetingPoint[];
  deletingId: string | null;
  onDelete: (id: string) => void;
  emptyMessage?: string;
  addButtonLabel?: string;
}

export function MeetingPointList({
  points,
  deletingId,
  onDelete,
  emptyMessage,
  addButtonLabel,
}: MeetingPointListProps) {
  return (
    <>
      <div className="space-y-5">
        <div className="grid gap-1 py-5">
          {points.length === 0 && (
            <div className="flex items-center flex-col gap-2 py-8">
              <X className="text-muted-foreground w-5 h-5" />
              <p className="text-muted-foreground text-xs text-center max-w-[200px]">
                {emptyMessage || "You haven't added where to meet your customers for this trip!"}
              </p>
            </div>
          )}
          {points.map((point) => (
            <PointCard
              key={point.id}
              onDelete={onDelete}
              isDeleting={deletingId === point.id}
              point={{
                id: point.id,
                excursion: point.tripId,
                location: {
                  ...point.location,
                  latitude: Number(point.location.latitude),
                  longitude: Number(point.location.longitude),
                },
                order: point.order,
                pointType: point.type,
                time: point.time,
              }}
            />
          ))}
        </div>
      </div>

      <div
        className={cn("flex w-full", points.length === 0 && "justify-center")}
      >
        <DialogTrigger
          render={
            <Button variant="ghost" type="button">
              <PlusIcon className="w-4 h-4 mr-2" />
              {addButtonLabel || "Add new meeting point"}
            </Button>
          }
        />
      </div>
    </>
  );
}
