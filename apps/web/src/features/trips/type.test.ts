import { describe, expect, it } from "vitest";
import { getTripStatsById, type TripStats } from "./type";

const makeStats = (overrides: Partial<TripStats> = {}): TripStats => ({
	tripId: "trip-1",
	bookings: {
		total: 0,
		pending: 0,
		confirmed: 0,
		cancelled: 0,
		rejected: 0,
	},
	participants: { total: 0, pending: 0, confirmed: 0 },
	revenue: {
		total: "0",
		pending: "0",
		confirmed: "0",
		cancelled: "0",
		rejected: "0",
	},
	calendars: {
		total: 0,
		active: 0,
		full: 0,
		cancelled: 0,
		capacity: 0,
		bookedSeats: 0,
		remainingSeats: 0,
		health: {
			activeDates: 0,
			fullDates: 0,
			cancelledDates: 0,
			remainingCapacity: 0,
		},
	},
	nextDeparture: {
		calendarId: null,
		startsAt: null,
		endsAt: null,
		startsInMs: null,
		endsInMs: null,
		isRunning: false,
		isFull: false,
	},
	views: {
		total: 0,
		uniqueVisitors: 0,
	},
	...overrides,
});

describe("getTripStatsById", () => {
	it("returns an empty lookup while stats are still loading", () => {
		const lookup = getTripStatsById(undefined);

		expect(lookup.size).toBe(0);
		expect(lookup.get("trip-1")).toBeUndefined();
	});

	it("indexes stats by tripId", () => {
		const stats = [
			makeStats({
				tripId: "trip-1",
				bookings: {
					total: 2,
					pending: 1,
					confirmed: 1,
					cancelled: 0,
					rejected: 0,
				},
			}),
			makeStats({ tripId: "trip-2" }),
		];

		const lookup = getTripStatsById(stats);

		expect(lookup.size).toBe(2);
		expect(lookup.get("trip-1")?.bookings.total).toBe(2);
		expect(lookup.get("trip-2")?.tripId).toBe("trip-2");
	});

	it("falls back to undefined for a trip missing from the stats payload", () => {
		const lookup = getTripStatsById([makeStats({ tripId: "trip-1" })]);

		expect(lookup.get("trip-999")).toBeUndefined();
	});
});
