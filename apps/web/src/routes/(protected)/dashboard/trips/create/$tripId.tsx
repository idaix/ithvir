import { useEffect } from "react";
import { createFileRoute, notFound, useParams } from "@tanstack/react-router";
import { queryClient, trpc } from "@/utils/trpc";
import { useQuery } from "@tanstack/react-query";

import type { Trip } from "@/features/trips/type";
import {
  CreateDialog,
  FormHeader,
  TripFormStepper,
  useCreateDialog,
} from "@/features/trips";
import DashboardContentLayout from "@/components/dashboard/layout";
import { useDashboardHeader } from "../../route";

export const Route = createFileRoute(
  "/(protected)/dashboard/trips/create/$tripId",
)({
  loader: async ({ params: { tripId } }) => {
    if (!tripId) throw null;

    let initialData: Trip | null = null;

    if (tripId === "new") return { initialData };

    const data = await queryClient.ensureQueryData(
      trpc.trip.getByTripId.queryOptions({ id: tripId }),
    );

    if (!data) throw notFound();

    initialData = data;

    return { initialData };
  },
  component: RouteComponent,
  notFoundComponent: () => {
    return <p>Trip not found!</p>;
  },
});

function RouteComponent() {
  const params = useParams({
    from: "/(protected)/dashboard/trips/create/$tripId",
  });
  const { initialData } = Route.useLoaderData();
  const createDialog = useCreateDialog();
  // Subscribe to live cache — when any mutation invalidates this query,
  // the component re-renders with fresh data without a page reload.
  const { data: trip } = useQuery({
    ...trpc.trip.getByTripId.queryOptions({ id: initialData?.id! }),
    initialData: initialData ?? undefined,
    enabled: !!initialData?.id,
  });

  const liveData = trip ?? initialData;
  const { setTitle } = useDashboardHeader();

  // open create dialog
  useEffect(() => {
    if (params.tripId === "new") {
      createDialog.onOpen();
      setTitle("New Trip");
    } else {
      createDialog.onClose();
      setTitle(liveData?.title ?? "Trip Details");
    }
  }, [params.tripId, createDialog.onOpen, setTitle, liveData?.title]);

  return (
    <>
      {params.tripId === "new" && <CreateDialog />}
      <FormHeader title={liveData?.title} status={liveData?.status} />
      <DashboardContentLayout>
        <TripFormStepper initialData={liveData} />
      </DashboardContentLayout>
    </>
  );
}
