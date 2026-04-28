import { Button } from "@/components/ui/button";
import { CalendarDays, Trash, ArrowRight } from "lucide-react";

type CalendarItemProps = {
  cal: {
    id: string;
    startingDate: string;
    endingDate: string;
    places: number;
  };
  deleteMutation: {
    mutate: (args: { id: string }) => void;
    isPending: boolean;
  };
};

const CalendarItem = ({ cal, deleteMutation }: CalendarItemProps) => {
  const start = new Date(cal.startingDate);
  const end = new Date(cal.endingDate);

  const isSameMonth =
    start.getMonth() === end.getMonth() &&
    start.getFullYear() === end.getFullYear();

  return (
    <div className="group relative flex flex-col gap-3 rounded-xl border bg-card p-4 shadow-sm transition-all hover:shadow-md sm:flex-row sm:items-center sm:justify-between sm:gap-4">
      {/* Main content */}
      <div className="flex items-start gap-3 sm:items-center">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 sm:h-10 sm:w-10">
          <CalendarDays className="h-4 w-4 text-primary sm:h-5 sm:w-5" />
        </div>

        <div className="flex flex-1 flex-wrap items-center gap-x-4 gap-y-1 sm:gap-x-6 sm:gap-y-2">
          {/* Date range - merged display for mobile when same month */}
          <div className="flex items-center gap-2">
            <div>
              <p className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                From
              </p>
              <p className="text-sm font-semibold tabular-nums">
                {start.toLocaleDateString(undefined, {
                  month: "short",
                  day: "numeric",
                  ...(isSameMonth ? {} : { year: "numeric" }),
                })}
              </p>
            </div>

            <ArrowRight className="mt-3 h-3.5 w-3.5 text-muted-foreground/60" />

            <div>
              <p className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                To
              </p>
              <p className="text-sm font-semibold tabular-nums">
                {end.toLocaleDateString(undefined, {
                  month: isSameMonth ? undefined : "short",
                  day: "numeric",
                  year: "numeric",
                })}
              </p>
            </div>
          </div>

          <div className="hidden h-8 w-px bg-border sm:block" />

          <div className="min-w-[60px]">
            <p className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
              Places
            </p>
            <p className="text-sm font-semibold tabular-nums">{cal.places}</p>
          </div>
        </div>
      </div>

      {/* Delete action - full width on mobile, subtle on desktop */}
      <Button
        type="button"
        variant="ghost"
        size="sm"
        className="h-10 w-full gap-2 rounded-lg text-sm font-medium text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive active:bg-destructive/20 sm:h-9 sm:w-auto sm:rounded-md sm:px-3 sm:opacity-0 sm:group-hover:opacity-100"
        onClick={() => deleteMutation.mutate({ id: cal.id })}
        disabled={deleteMutation.isPending}
      >
        <Trash className="h-4 w-4" />
        <span className="sm:sr-only">Remove</span>
        <span className="hidden sm:inline">Remove</span>
      </Button>
    </div>
  );
};

export default CalendarItem;
