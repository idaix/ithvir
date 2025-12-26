import { createFileRoute, notFound } from "@tanstack/react-router";
import { trpc, type RouterOutputs } from "@/utils/trpc";

import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { TripFormStepper } from "@/features/trips/forms/stepper";

export type Trip = RouterOutputs["trip"]["getById"];

export const Route = createFileRoute(
  "/(protected)/dashboard/trips/create/$tripId"
)({
  loader: async ({ params: { tripId }, context }) => {
    let initialData: Trip | null | undefined = null;

    const query = await context.trpc.trip.getById.queryOptions({ id: tripId });
    console.log(query);
    return { initialData };
  },
  component: RouteComponent,
  notFoundComponent: () => {
    return <p>Trip not found!</p>;
  },
});

function RouteComponent() {
  const { initialData } = Route.useLoaderData();
  return <TripFormStepper />;
}
