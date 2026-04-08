import { createFileRoute, notFound } from "@tanstack/react-router";
import { queryClient, trpc } from "@/utils/trpc";
import { useQuery } from "@tanstack/react-query";

import type { Trip } from "@/features/trips/type";
import { FormHeader, TripFormStepper } from "@/features/trips";
import DashboardContentLayout from "@/components/dashboard/layout";

export const Route = createFileRoute(
  "/(protected)/dashboard/trips/create/$tripId",
)({
  loader: async ({ params: { tripId } }) => {
    if (!tripId) throw null;

    let initialData: Trip | null = null;

    if (tripId === "new") return { initialData };

    const data = await queryClient.ensureQueryData(
      trpc.trip.getById.queryOptions({ id: tripId }),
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
  const { initialData } = Route.useLoaderData();

  // Subscribe to live cache — when any mutation invalidates this query,
  // the component re-renders with fresh data without a page reload.
  const { data: trip } = useQuery({
    ...trpc.trip.getById.queryOptions({ id: initialData?.id! }),
    initialData: initialData ?? undefined,
    enabled: !!initialData?.id,
  });

  const liveData = trip ?? initialData;

  return (
    <>
      <FormHeader title={liveData?.title} status={liveData?.status} />
      <DashboardContentLayout>
        <TripFormStepper initialData={liveData} />
      </DashboardContentLayout>
    </>
  );
}
