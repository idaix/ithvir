import { createFileRoute, notFound } from "@tanstack/react-router";
import { queryClient, trpc } from "@/utils/trpc";

import { TripFormStepper } from "@/features/trips/forms/stepper";
import type { Trip } from "@/features/trips/forms";

export const Route = createFileRoute(
  "/(protected)/dashboard/trips/create/$tripId"
)({
  loader: async ({ params: { tripId } }) => {
    if (!tripId) throw null;

    let initialData: Trip | null = null;

    if (tripId === "new") return { initialData };

    const data = await queryClient.ensureQueryData(
      trpc.trip.getById.queryOptions({ id: tripId })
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

  console.log("***DATA***", initialData);
  return <TripFormStepper initialData={initialData} />;
}
