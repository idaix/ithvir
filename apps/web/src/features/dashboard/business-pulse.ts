import type { TripStats } from "@/features/trips/type";

/**
 * A single business-wide up next departure. Comes either from a running trip
 * (isRunning) or the closest upcoming one. Mirrors the per-trip shape but
 * carries the owning trip so the pulse can link somewhere.
 */
export type UpcomingDeparture = {
	tripId: string;
	tripTitle: string;
	startsInMs: number | null;
	endsInMs: number | null;
	isRunning: boolean;
	isFull: boolean;
	startsAt: string | null;
	endsAt: string | null;
};

export type TopTrip = {
	tripId: string;
	tripTitle: string;
	mediaUrl?: string;
	confirmedRevenue: number;
	confirmedBookings: number;
};

/**
 * Business-wide pulse computed client-side from the per-trip stats endpoint.
 * Deliberately pure: keeps the home dashboard free of a second aggregation
 * service until the dashboard needs data the trip stats endpoint can not provide.
 */
export type BusinessPulse = {
	totalConfirmedRevenue: number;
	totalPendingBookings: number;
	totalSeatsBooked: number;
	totalCapacity: number;
	tripsWithDates: number;
	upcomingDepartures: UpcomingDeparture[];
	topTrips: TopTrip[];
};

export function toMoneyNumber(value: string): number {
	const parsed = Number.parseFloat(value);
	return Number.isNaN(parsed) ? 0 : parsed;
}

export const EMPTY_PULSE: BusinessPulse = {
	totalConfirmedRevenue: 0,
	totalPendingBookings: 0,
	totalSeatsBooked: 0,
	totalCapacity: 0,
	tripsWithDates: 0,
	upcomingDepartures: [],
	topTrips: [],
};

function toUpcomingDeparture(
	stats: TripStats,
	title: string,
): UpcomingDeparture | null {
	const next = stats.nextDeparture;
	if (!next || next.calendarId === null) return null;

	return {
		tripId: stats.tripId,
		tripTitle: title,
		startsInMs: next.startsInMs,
		endsInMs: next.endsInMs,
		isRunning: next.isRunning,
		isFull: next.isFull,
		startsAt: next.startsAt,
		endsAt: next.endsAt,
	};
}

function departureSortKey(a: UpcomingDeparture): {
	runningFirst: number;
	time: number;
} {
	// Running departures are the most urgent and always lead the list,
	// then upcoming ones ordered by time to start.
	if (a.isRunning) {
		return { runningFirst: 0, time: a.endsInMs ?? Number.POSITIVE_INFINITY };
	}
	return { runningFirst: 1, time: a.startsInMs ?? Number.POSITIVE_INFINITY };
}

/**
 * Aggregates the per-trip dashboard stats into a top-level business pulse.
 *
 * @param stats Per-trip stats from `trip.getDashboardStats`.
 * @param titlesById Map of tripId -> display title (from basic trip listing).
 */
export function computeBusinessPulse(
	stats: TripStats[] = [],
	titlesById: ReadonlyMap<string, string> = new Map(),
): BusinessPulse {
	const pulse: BusinessPulse = {
		totalConfirmedRevenue: 0,
		totalPendingBookings: 0,
		totalSeatsBooked: 0,
		totalCapacity: 0,
		tripsWithDates: 0,
		upcomingDepartures: [],
		topTrips: [],
	};

	for (const stat of stats) {
		const title = titlesById.get(stat.tripId) ?? "Untitled trip";

		pulse.totalConfirmedRevenue += toMoneyNumber(stat.revenue.confirmed);
		pulse.totalPendingBookings += stat.bookings.pending;
		pulse.totalSeatsBooked += stat.calendars.bookedSeats;
		pulse.totalCapacity += stat.calendars.capacity;

		if (stat.calendars.total > 0) {
			pulse.tripsWithDates += 1;
		}

		const departure = toUpcomingDeparture(stat, title);
		if (departure) pulse.upcomingDepartures.push(departure);
	}

	pulse.upcomingDepartures.sort((a, b) => {
		const ka = departureSortKey(a);
		const kb = departureSortKey(b);
		return ka.runningFirst - kb.runningFirst || ka.time - kb.time;
	});

	pulse.topTrips = stats
		.filter((stat) => toMoneyNumber(stat.revenue.confirmed) > 0)
		.map((stat) => ({
			tripId: stat.tripId,
			tripTitle: titlesById.get(stat.tripId) ?? "Untitled trip",
			confirmedRevenue: toMoneyNumber(stat.revenue.confirmed),
			confirmedBookings: stat.bookings.confirmed,
		}))
		.sort((a, b) => b.confirmedRevenue - a.confirmedRevenue)
		.slice(0, 5);

	return pulse;
}
