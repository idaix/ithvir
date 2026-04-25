import type { RouterOutputs } from "@/utils/trpc";

export type Trip = RouterOutputs["trip"]["getByTripId"];
export type PointType = "MEETING_POINT" | "DROP_OFF_POINT" | "DESTINATION";
export interface ITripForm {
  initialData: Trip;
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
  pointType: PointType;
  order: number;
  time: string;
};

export interface MeetingPointLocation {
  id?: string;
  city: string;
  address: string | null;
  longitude: string; // stored as string in cache
  latitude: string;
}

export interface MeetingPoint {
  id: string;
  tripId: string;
  type: PointType;
  time: string;
  order: number;
  location: MeetingPointLocation;
}

// The args shape shared between the form hook and the upsert hook
export interface UpsertMeetingPointArgs {
  tripId: string;
  name: string;
  location: {
    id?: string;
    city: string;
    address: string | null;
    longitude: number; // number going IN, string coming OUT of cache
    latitude: number;
  };
  time: Date;
  description: string;
}
