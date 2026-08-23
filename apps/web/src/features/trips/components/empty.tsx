import { Button } from "@/components/ui/button";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import { Link } from "@tanstack/react-router";
import { PlusIcon } from "lucide-react";

function StackedCardsIllustration() {
  return (
    <div className="relative h-24 w-52" aria-hidden="true">
      {/* Back card */}
      <div className="bg-muted/60 dark:bg-muted/30 border-border/50 absolute inset-x-6 top-0 h-6 rounded-t-lg border" />
      {/* Middle card */}
      <div className="bg-muted/80 dark:bg-muted/50 border-border/60 absolute inset-x-3 top-3 h-6 rounded-t-lg border" />
      {/* Front card */}
      <div className="bg-background border-border absolute inset-x-0 top-6 flex h-16 items-center gap-3 rounded-lg border px-4 shadow-sm">
        <div className="bg-muted size-8 shrink-0 rounded" />
        <div className="flex flex-1 flex-col gap-1.5">
          <div className="bg-muted h-2.5 w-3/4 rounded" />
          <div className="bg-muted/60 h-2 w-1/2 rounded" />
        </div>
      </div>
      {/* Fade overlay */}
      <div className="from-background/0 via-background/60 to-background pointer-events-none absolute inset-x-0 bottom-0 h-8 bg-linear-to-b" />
    </div>
  );
}

export function EmptyTrip() {
  return (
    <Empty className="py-12">
      <EmptyHeader>
        <EmptyMedia>
          <StackedCardsIllustration />
        </EmptyMedia>
        <EmptyTitle>No trips created yet</EmptyTitle>
        <EmptyDescription>
          Create a trip itinerary and share the booking link with your clients.
        </EmptyDescription>

        <EmptyContent>
          <Button
            variant={"default"}
            render={
              <Link
                to="/dashboard/trips/create/$tripId"
                params={{ tripId: "new" }}
              />
            }
          >
            <PlusIcon className="size-4" />
            Create your first ✨trip✨
          </Button>
        </EmptyContent>
      </EmptyHeader>
    </Empty>
  );
}
