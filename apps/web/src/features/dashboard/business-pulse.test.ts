import { describe, expect, it } from "vitest";
import type { TripStats } from "@/features/trips/type";
import {
	computeBusinessPulse,
	EMPTY_PULSE,
	type TopTrip,
	toMoneyNumber,
} from "./business-pulse";

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;

const emptyStats = (tripId: string): TripStats => ({
	tripId,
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
});

describe("toMoneyNumber", () => {
	it("parses decimal strings safely", () => {
		expect(toMoneyNumber("1250.50")).toBe(1250.5);
		expect(toMoneyNumber("0")).toBe(0);
		expect(toMoneyNumber("not-a-number")).toBe(0);
	});
});

describe("computeBusinessPulse", () => {
	it("returns an empty pulse when given no stats", () => {
		const pulse = computeBusinessPulse();
		expect(pulse).toEqual(EMPTY_PULSE);
	});

	it("aggregates confirmed revenue, pending bookings, and seats across trips", () => {
		const a = emptyStats("a");
		a.revenue.confirmed = "1000";
		a.bookings.pending = 2;
		a.calendars.capacity = 24;
		a.calendars.bookedSeats = 18;

		const b = emptyStats("b");
		b.revenue.confirmed = "500.50";
		b.bookings.pending = 1;
		b.calendars.capacity = 12;
		b.calendars.bookedSeats = 3;
		b.calendars.total = 1;

		const titles = new Map([
			["a", "Trip A"],
			["b", "Trip B"],
		]);

		const pulse = computeBusinessPulse([a, b], titles);

		expect(pulse.totalConfirmedRevenue).toBe(1500.5);
		expect(pulse.totalPendingBookings).toBe(3);
		expect(pulse.totalSeatsBooked).toBe(21);
		expect(pulse.totalCapacity).toBe(36);
		expect(pulse.tripsWithDates).toBe(1);
	});

	it("orders upcoming departures by urgency, running trips first", () => {
		const far = emptyStats("far");
		far.nextDeparture = {
			calendarId: "c1",
			startsAt: "2026-01-15T00:00:00.000Z",
			endsAt: "2026-01-18T00:00:00.000Z",
			startsInMs: 5 * DAY,
			endsInMs: null,
			isRunning: false,
			isFull: false,
		};

		const soon = emptyStats("soon");
		soon.nextDeparture = {
			calendarId: "c2",
			startsAt: "2026-01-10T00:00:00.000Z",
			endsAt: "2026-01-13T00:00:00.000Z",
			startsInMs: 1 * DAY,
			endsInMs: null,
			isRunning: false,
			isFull: false,
		};

		const running = emptyStats("running");
		running.nextDeparture = {
			calendarId: "c3",
			startsAt: "2025-12-30T00:00:00.000Z",
			endsAt: "2026-01-02T00:00:00.000Z",
			startsInMs: null,
			endsInMs: 2 * DAY,
			isRunning: true,
			isFull: false,
		};

		const noDeparture = emptyStats("none");

		const titles = new Map([
			["far", "Far trip"],
			["soon", "Soon trip"],
			["running", "Running trip"],
			["none", "No dates trip"],
		]);

		const pulse = computeBusinessPulse(
			[far, soon, running, noDeparture],
			titles,
		);

		expect(pulse.upcomingDepartures.map((d) => d.tripId)).toEqual([
			"running",
			"soon",
			"far",
		]);
		expect(pulse.upcomingDepartures[0]?.isRunning).toBe(true);
	});

	it("flags full departures", () => {
		const full = emptyStats("full");
		full.nextDeparture = {
			calendarId: "c1",
			startsAt: null,
			endsAt: null,
			startsInMs: DAY,
			endsInMs: null,
			isRunning: false,
			isFull: true,
		};

		const pulse = computeBusinessPulse(
			[full],
			new Map([["full", "Full trip"]]),
		);

		expect(pulse.upcomingDepartures[0]?.isFull).toBe(true);
	});

	it("ranks top trips by confirmed revenue, taking the top 5", () => {
		const stats: TripStats[] = [];
		const titles = new Map<string, string>();
		for (let i = 1; i <= 6; i += 1) {
			const id = `trip-${i}`;
			const s = emptyStats(id);
			s.revenue.confirmed = String(i * 100);
			s.bookings.confirmed = i;
			stats.push(s);
			titles.set(id, `Trip ${i}`);
		}

		const pulse = computeBusinessPulse(stats, titles);

		expect(pulse.topTrips).toHaveLength(5);
		expect(pulse.topTrips[0]?.tripId).toBe("trip-6");
		expect(pulse.topTrips.map((t: TopTrip) => t.tripId)).toEqual([
			"trip-6",
			"trip-5",
			"trip-4",
			"trip-3",
			"trip-2",
		]);
	});

	it("excludes trips with no confirmed revenue from top trips", () => {
		const a = emptyStats("a");
		a.revenue.confirmed = "0";
		const b = emptyStats("b");
		b.revenue.confirmed = "250";

		const pulse = computeBusinessPulse([a, b], new Map());

		expect(pulse.topTrips.map((t) => t.tripId)).toEqual(["b"]);
	});
});
