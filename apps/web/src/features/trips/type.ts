import type { RouterOutputs } from "@/utils/trpc";

export type Trip = RouterOutputs["trip"]["getById"];
export interface ITripForm {
  initialData?: Trip;
}
