import type { RouterOutputs } from "@/utils/trpc";

export type Trip = NonNullable<RouterOutputs["trip"]["getByTripId"]>;

export type PublishedTrip = RouterOutputs["trip"]["getPublished"];
export type TripLocation = PublishedTrip["locations"][number];
export type TripCalendar = PublishedTrip["calendars"][number];
export type TripProgram = PublishedTrip["programs"][number];
export type PointType = "MEETING_POINT" | "DROP_OFF_POINT" | "DESTINATION";
export interface ITripForm {
	initialData: Trip | null;
}

export interface ITripInitialData {
	initialData: Trip;
}

export type Location = {
	id?: string;
	city: string | null;
	address: string | null;
	country: string | null;
	longitude: number;
	latitude: number;
};

export type ExcursionLocation = {
	id: string;
	excursion: string;
	location: Location;
	pointType: PointType | string;
	order: number;
	time: string | null;
};

export interface MeetingPointLocation {
	id?: string;
	city: string | null;
	address: string | null;
	longitude: string;
	latitude: string;
	country: string | null;
}

export interface MeetingXPoint {
	id: string;
	name: string;
	description: string | null;
	locationId: string;
	tripId: string;
	type: PointType | string;
	time: string | null;
	order: number;
	location: MeetingPointLocation;
}

export interface MeetingPoint {
	id: string;
	name: string;
	locationId: string;
	type: PointType;
	time: string | null;
	description: string | null;
	tripId: string;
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
		country: string | null;
	};
	time: Date;
	description: string;
}

export type TripSummary = RouterOutputs["trip"]["getByOrganization"][number];

export type TripStats = RouterOutputs["trip"]["getDashboardStats"][number];

export type TripStatsLookup = ReadonlyMap<string, TripStats>;

export type TripSummaryWithStats = TripSummary & { stats?: TripStats };

export type TripCalendarOverview =
	RouterOutputs["trip"]["getCalendarOv"][number];

export type TripCalendarView = NonNullable<
	TripCalendarOverview["activeCalendar"] | TripCalendarOverview["nextCalendar"]
>;

export function getTripStatsById(
	stats: TripStats[] | undefined,
): TripStatsLookup {
	return new Map((stats ?? []).map((s) => [s.tripId, s]));
}

export type TripSummaryWithCalendar = TripSummary & {
	/**
	 * Every live (currently running) or upcoming calendar for this trip.
	 * getCalendarOv now returns one row PER CALENDAR, so a trip with several
	 * active/upcoming departures will have multiple entries here — never
	 * collapse this back into a single object.
	 */
	overviews: TripCalendarOverview[];
};
