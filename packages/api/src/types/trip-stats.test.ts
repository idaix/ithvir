import { describe, expect, expectTypeOf, it } from "vitest";
import type {
	IsoDateTimeString,
	MoneyString,
	TripDashboardStats,
	TripNextDeparture,
} from "./trip-stats";

const EMPTY_STATS: TripDashboardStats = {
	tripId: "trip-1",
	bookings: {
		total: 0,
		pending: 0,
		confirmed: 0,
		cancelled: 0,
		rejected: 0,
	},
	participants: {
		total: 0,
		pending: 0,
		confirmed: 0,
	},
	revenue: {
		total: "0.00",
		pending: "0.00",
		confirmed: "0.00",
		cancelled: "0.00",
		rejected: "0.00",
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
};

describe("tripStats contract", () => {
	it("accepts a zero-filled empty shape", () => {
		expect(EMPTY_STATS.bookings.total).toBe(0);
		expect(EMPTY_STATS.calendars.capacity).toBe(0);
	});

	it("encodes revenue and datetimes as transport-safe strings", () => {
		const running: TripDashboardStats = {
			...EMPTY_STATS,
			revenue: {
				total: "1250.00",
				pending: "250.00",
				confirmed: "1000.00",
				cancelled: "0.00",
				rejected: "0.00",
			},
			nextDeparture: {
				calendarId: "cal-1",
				startsAt: "2026-09-01T09:00:00.000Z",
				endsAt: "2026-09-03T17:00:00.000Z",
				startsInMs: null,
				endsInMs: 7200000,
				isRunning: true,
				isFull: false,
			},
		};

		expectTypeOf(running.revenue.confirmed).toEqualTypeOf<MoneyString>();
		expectTypeOf(
			running.nextDeparture.startsAt,
		).toEqualTypeOf<IsoDateTimeString | null>();
		expect(running.revenue.confirmed).toBe("1000.00");
		expect(running.nextDeparture.isRunning).toBe(true);
	});

	it("keeps running/upcoming semantics disjoint via nullable ms fields", () => {
		const upcoming: TripNextDeparture = {
			calendarId: "cal-2",
			startsAt: "2026-09-10T09:00:00.000Z",
			endsAt: "2026-09-12T17:00:00.000Z",
			startsInMs: 345600000,
			endsInMs: null,
			isRunning: false,
			isFull: true,
		};
		const running: TripNextDeparture = {
			calendarId: "cal-1",
			startsAt: "2026-09-01T09:00:00.000Z",
			endsAt: "2026-09-03T17:00:00.000Z",
			startsInMs: null,
			endsInMs: 7200000,
			isRunning: true,
			isFull: false,
		};

		if (!upcoming.isRunning) {
			expectTypeOf(upcoming.startsInMs).toEqualTypeOf<number | null>();
			expectTypeOf(upcoming.endsInMs).toEqualTypeOf<number | null>();
		}
		expect(upcoming.isFull).toBe(true);
		expect(running.endsInMs).toBe(7200000);
	});

	it("exposes every booking status as a cancellable count", () => {
		const byStatus: Record<string, number> = EMPTY_STATS.bookings;
		expect(byStatus).toHaveProperty("pending");
		expect(byStatus).toHaveProperty("confirmed");
		expect(byStatus).toHaveProperty("cancelled");
		expect(byStatus).toHaveProperty("rejected");
	});
});
