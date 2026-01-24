import type { RouterOutputs } from "@/utils/trpc";
import type { UUID } from "crypto";

export type Trip = RouterOutputs["trip"]["getById"];
export interface ITripForm {
  initialData?: Trip;
}

export type Location = {
  latitude: number;
  longitude: number;
  address: string;
};

export type ExcursionLocation = {
  id: number;
  excursion: UUID;
  location: Location;
  point_type: "meeting" | "drop_off" | "destination";
  order: number;
  time: string;
};
