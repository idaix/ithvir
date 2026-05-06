import { Button } from "@/components/ui/button";
import { PlusIcon, TrashIcon, Edit2Icon } from "lucide-react";

type ProgramDay = {
  id: string;
  dayNumber: number;
  title: string;
  description?: string | null;
};

interface ProgramListProps {
  days: ProgramDay[];
  onAdd: () => void;
  onEdit: (day: ProgramDay) => void;
  onDelete: (id: string) => void;
  deletingId: string | null;
}

export function ProgramList({ days, onAdd, onEdit, onDelete, deletingId }: ProgramListProps) {
  if (days.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center p-8 text-center border-2 border-dashed rounded-lg bg-muted/50">
        <h3 className="mt-4 text-lg font-semibold">No days added yet</h3>
        <p className="mb-4 text-sm text-muted-foreground">
          Create a day-by-day program to let travelers know what to expect.
        </p>
        <Button onClick={onAdd}>
          <PlusIcon className="w-4 h-4 mr-2" />
          Add Day 1
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {days.map((day) => (
        <div key={day.id} className="p-4 border rounded-lg bg-card">
          <div className="flex items-start justify-between">
            <div className="space-y-1">
              <h4 className="font-semibold text-md">
                Day {day.dayNumber}: {day.title}
              </h4>
              {day.description && (
                <div 
                  className="text-sm text-muted-foreground line-clamp-3 prose prose-sm max-w-none"
                  dangerouslySetInnerHTML={{ __html: day.description }}
                />
              )}
            </div>
            <div className="flex space-x-2">
              <Button
                variant="ghost"
                size="icon"
                onClick={() => onEdit(day)}
                disabled={deletingId === day.id}
              >
                <Edit2Icon className="w-4 h-4 text-muted-foreground hover:text-primary" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => onDelete(day.id)}
                disabled={deletingId === day.id}
              >
                <TrashIcon className="w-4 h-4 text-muted-foreground hover:text-destructive" />
              </Button>
            </div>
          </div>
        </div>
      ))}
      <Button
        variant="outline"
        className="w-full border-dashed"
        onClick={onAdd}
      >
        <PlusIcon className="w-4 h-4 mr-2" />
        Add Day {days.length + 1}
      </Button>
    </div>
  );
}
