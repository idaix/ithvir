import { PlusIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DialogTrigger } from "@/components/ui/dialog";
import PointCard from "@/features/trips/components/point-card";
import type { MeetingPoint } from "@/features/trips/type";
import { MeetingPointEmptyState } from "./empty-state";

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
  const isEmpty = points.length === 0;

  return (
    <>
      <div className="space-y-5 ">
        <div className="grid gap-3 py-5">
          {isEmpty ? (
            <MeetingPointEmptyState
              emptyMessage={emptyMessage}
              addButtonLabel={addButtonLabel}
            />
          ) : (
            points.map((point) => (
              <PointCard
                key={point.id}
                onDelete={onDelete}
                isDeleting={deletingId === point.id}
                point={point}
              />
            ))
          )}
        </div>
      </div>

      {/* Only render the separate footer button if there are already points in the list */}
      {!isEmpty && (
        <div className="flex w-full">
          <DialogTrigger
            render={
              <Button variant="ghost" type="button">
                <PlusIcon className="w-4 h-4 mr-2" />
                {addButtonLabel || "Add new meeting point"}
              </Button>
            }
          />
        </div>
      )}
    </>
  );
}
