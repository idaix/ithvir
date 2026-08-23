import type { RouterOutputs } from "@/utils/trpc";

export type Trip = NonNullable<RouterOutputs["trip"]["getByTripId"]>;
export type BasicTrips = NonNullable<
  RouterOutputs["trip"]["getByOrganizationBasic"]
>;
