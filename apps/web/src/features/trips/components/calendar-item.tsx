import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { CalendarDays, Clock, Trash } from "lucide-react";

type CalendarItemProps = {
  cal: {
    id: string;
    startingDate: string;
    endingDate: string;
    places: number;
    activityStartTime?: string | null;
    activityEndTime?: string | null;
  };
  deleteMutation: {
    mutate: (args: { id: string }) => void;
    isPending: boolean;
  };
};

function formatTime(dateStr: string): string {
  const date = new Date(dateStr);
  return date.toLocaleTimeString(undefined, {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
}

const CalendarItem = ({ cal, deleteMutation }: CalendarItemProps) => {
  const start = new Date(cal.startingDate);
  const end = new Date(cal.endingDate);

  const isSameMonth =
    start.getMonth() === end.getMonth() &&
    start.getFullYear() === end.getFullYear();

  const startStr = start.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
  });

  const endStr = end.toLocaleDateString(undefined, {
    month: isSameMonth ? undefined : "short",
    day: "numeric",
  });

  const hasTime = cal.activityStartTime || cal.activityEndTime;

  return (
    <Card className="w-fit">
      <CardContent className="flex items-center justify-between p-3.5 gap-4">
        <div className="flex items-center gap-3.5 min-w-0">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-muted border">
            <CalendarDays className="h-4 w-4 text-muted-foreground" />
          </div>

          <div className="flex flex-col gap-0.5 min-w-0">
            <p className="text-sm font-medium tabular-nums truncate">
              {startStr} — {endStr}, {end.getFullYear()}
            </p>
            <div className="flex items-center gap-2">
              <p className="text-xs text-muted-foreground">
                {cal.places} {cal.places === 1 ? "place" : "places"}
              </p>
              {hasTime && (
                <p className="text-xs text-muted-foreground flex items-center gap-1">
                  <Clock className="h-3 w-3" />
                  {cal.activityStartTime && formatTime(cal.activityStartTime)}
                  {cal.activityStartTime && cal.activityEndTime && " – "}
                  {cal.activityEndTime && formatTime(cal.activityEndTime)}
                </p>
              )}
            </div>
          </div>
        </div>

        <Button
          type="button"
          variant="destructive-outline"
          size="icon"
          onClick={() => deleteMutation.mutate({ id: cal.id })}
          disabled={deleteMutation.isPending}
        >
          <Trash />
        </Button>
      </CardContent>
    </Card>
  );
};

export default CalendarItem;
