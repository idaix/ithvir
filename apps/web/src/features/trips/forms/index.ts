import type { RouterOutputs } from "@/utils/trpc";

export { TitleForm as Step1 } from "./title-form";
export { PlacesAndDurationForm as Step2 } from "./places-duration-form";

export type Trip = RouterOutputs["trip"]["getById"];
export interface ITripForm {
  initialData?: Trip;
}
