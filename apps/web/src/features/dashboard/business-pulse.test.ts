import { describe, expect, it } from "vitest";
import type { TripStats } from "@/features/trips/type";
import {
	computeBusinessPulse,
	computeRevenueBreakdown,
	EMPTY_PULSE,
	EMPTY_REVENUE_BREAKDOWN,
	getMonthlyRevenue,
	getTripPerformanceRows,
	toMoneyNumber,
} from "./business-pulse";
import type { RecentBooking } from "./components/recent-bookings";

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
		expect(pulse.totalViews).toBe(0);
		expect(pulse.totalUniqueVisitors).toBe(0);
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
});

// ─── Revenue breakdown ────────────────────────────────────────────────────────

describe("computeRevenueBreakdown", () => {
	it("returns an empty breakdown when given no stats", () => {
		expect(computeRevenueBreakdown()).toEqual(EMPTY_REVENUE_BREAKDOWN);
	});

	it("sums each revenue status across all trips", () => {
		const a = emptyStats("a");
		a.revenue.confirmed = "1000";
		a.revenue.pending = "300";
		a.revenue.cancelled = "120.50";
		a.revenue.rejected = "0";

		const b = emptyStats("b");
		b.revenue.confirmed = "500";
		b.revenue.pending = "0";
		b.revenue.cancelled = "40";
		b.revenue.rejected = "10.25";

		const breakdown = computeRevenueBreakdown([a, b]);

		expect(breakdown).toEqual({
			confirmed: 1500,
			pending: 300,
			cancelled: 160.5,
			rejected: 10.25,
		});
	});
});

// ─── Trip performance rows ────────────────────────────────────────────────────

describe("getTripPerformanceRows", () => {
	it("returns an empty list when given no stats", () => {
		expect(getTripPerformanceRows()).toEqual([]);
	});

	it("maps per-trip stats into rows, most profitable first", () => {
		const a = emptyStats("a");
		a.revenue.confirmed = "2000";
		a.bookings.pending = 2;
		a.bookings.confirmed = 3;
		a.calendars.capacity = 24;
		a.calendars.bookedSeats = 18;

		const b = emptyStats("b");
		b.revenue.confirmed = "1500";

		const titles = new Map([
			["a", "Trip A"],
			["b", "Trip B"],
			["c", "Trip C"],
		]);

		const rows = getTripPerformanceRows([emptyStats("c"), a, b], titles);

		expect(rows.map((r) => r.tripId)).toEqual(["a", "b", "c"]);
		expect(rows[0]).toMatchObject({
			tripTitle: "Trip A",
			confirmedRevenue: 2000,
			pendingBookings: 2,
			confirmedBookings: 3,
			bookedSeats: 18,
			capacity: 24,
			nextDeparture: null,
		});
	});

	it("carries the next departure through", () => {
		const stat = emptyStats("x");
		stat.nextDeparture = {
			calendarId: "c1",
			startsAt: "2026-05-10T00:00:00.000Z",
			endsAt: "2026-05-13T00:00:00.000Z",
			startsInMs: 3 * DAY,
			endsInMs: null,
			isRunning: false,
			isFull: true,
		};

		const [row] = getTripPerformanceRows([stat], new Map([["x", "Trip X"]]));

		expect(row?.nextDeparture).toMatchObject({
			tripTitle: "Trip X",
			startsAt: "2026-05-10T00:00:00.000Z",
			isRunning: false,
			isFull: true,
		});
	});

	it("falls back to Untitled trip for missing titles", () => {
		const [row] = getTripPerformanceRows([emptyStats("a")]);
		expect(row?.tripTitle).toBe("Untitled trip");
	});
});

// ─── Monthly revenue ──────────────────────────────────────────────────────────

describe("getMonthlyRevenue", () => {
	const booking = (overrides: Record<string, unknown>): RecentBooking =>
		({
			status: "CONFIRMED",
			totalAmount: "0",
			...overrides,
		}) as unknown as RecentBooking;

	const toDates = (offset: number) =>
		new Date(
			new Date().getFullYear(),
			new Date().getMonth() + offset,
			15,
		).toISOString();

	it("groups confirmed bookings by month, ignoring other statuses", () => {
		const data = getMonthlyRevenue([
			booking({
				status: "CONFIRMED",
				totalAmount: "1000",
				createdAt: toDates(0),
			}),
			booking({
				status: "CONFIRMED",
				totalAmount: "500",
				createdAt: toDates(0),
			}),
			booking({
				status: "PENDING",
				totalAmount: "9999",
				createdAt: toDates(0),
			}),
		]);

		const expectedMonth = new Date().toISOString().slice(0, 7);
		expect(data.find((b) => b.month === expectedMonth)?.revenue).toBe(1500);
	});

	it("returns the requested number of months, oldest first, zero-filled", () => {
		const data = getMonthlyRevenue(
			[booking({ totalAmount: "200", createdAt: toDates(0) })],
			4,
		);

		expect(data).toHaveLength(4);
		expect(data[0]?.revenue).toBe(0);
		expect(data.every((b, i) => i === 0 || b.month > data[i - 1].month)).toBe(
			true,
		);
		expect(data[3]?.revenue).toBe(200);
	});

	it("excludes revenue from bookings outside the window", () => {
		const data = getMonthlyRevenue(
			[booking({ totalAmount: "9999", createdAt: toDates(-12) })],
			3,
		);

		expect(data).toHaveLength(3);
		expect(data.every((b) => b.revenue === 0)).toBe(true);
	});

	it("returns an empty all-zero series when given no bookings", () => {
		const data = getMonthlyRevenue([], 3);

		expect(data).toHaveLength(3);
		expect(data.every((b) => b.revenue === 0)).toBe(true);
	});
});
