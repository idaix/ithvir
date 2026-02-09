import type { RouterOutputs } from "@/utils/trpc";

export type Trip = RouterOutputs["trip"]["getById"];
export interface ITripForm {
  initialData?: Trip;
}

export type Location = {
  id?: string;
  city: string;
  longitude: number;
  latitude: number;
};

export type ExcursionLocation = {
  id: string;
  excursion: string;
  location: Location;
  pointType: "MEETING_POINT" | "DROP_OFF_POINT" | "DESTINATION";
  order: number;
  time: string;
};
