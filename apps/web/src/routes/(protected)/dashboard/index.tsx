import { useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { trpc } from "@/utils/trpc";
import DashboardContentLayout from "@/components/dashboard/layout";
import { useEffect } from "react";
import { useDashboardHeader } from "./route";

export const Route = createFileRoute("/(protected)/dashboard/")({
  component: RouteComponent,
});

function RouteComponent() {
  const privateData = useQuery(trpc.privateData.queryOptions());
  const { session } = Route.useRouteContext();
  const { setTitle } = useDashboardHeader();

  useEffect(() => {
    setTitle(`Welcome ${session.data?.user?.name || ""}`);
  }, [setTitle, session.data?.user?.name]);

  return (
    <DashboardContentLayout>
      <div className="grid auto-rows-min gap-4 md:grid-cols-3">
        <div className="bg-card aspect-video rounded-xl" />
        <div className="bg-card aspect-video rounded-xl" />
        <div className="bg-card aspect-video rounded-xl" />
      </div>
    </DashboardContentLayout>
  );
}
