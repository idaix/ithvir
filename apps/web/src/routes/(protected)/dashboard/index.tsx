import { createFileRoute } from "@tanstack/react-router";
import DashboardContentLayout from "@/components/dashboard/layout";
import { useEffect } from "react";
import { useDashboardHeader } from "./route";
import { EmptyTrip } from "@/features/trips/components/empty";
import { Card } from "@/components/ui/card";
import { DotPattern } from "@/components/patterns/dot-pattern";
import { useQuery } from "@tanstack/react-query";
import { trpc } from "@/utils/trpc";

export const Route = createFileRoute("/(protected)/dashboard/")({
  component: RouteComponent,
});

function RouteComponent() {
  const { session } = Route.useRouteContext();
  const { setTitle } = useDashboardHeader();

  useEffect(() => {
    setTitle(`Welcome ${session.data?.user?.name || ""}`);
  }, [setTitle, session.data?.user?.name]);

  const trips = useQuery(trpc.trip.getByOrganization.queryOptions());

  // Only consider it empty if the fetch is done AND there's no data
  const isEmpty = !trips.isPending && !trips.data?.length;

  return (
    <DashboardContentLayout>
      {isEmpty && (
        <Card className="overflow-hidden">
          <DotPattern glow={true} className="w-[98%] h-[98%] mx-auto my-auto" />
          <EmptyTrip />
        </Card>
      )}

      <div className="grid auto-rows-min gap-4 md:grid-cols-3">
        <Card className="aspect-video" />
        <Card className="aspect-video" />
        <Card className="aspect-video" />
      </div>
    </DashboardContentLayout>
  );
}
