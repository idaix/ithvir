import { BookingStatus, Prisma } from "@ithvir/db";
import { beforeEach, describe, expect, it, vi } from "vitest";

import "../test/prisma-mock";
import { prismaMock } from "../test/prisma-mock";
import type { TripDashboardStats } from "../types/trip-stats";

import { TripStatsService } from "./trip-stats.service";

const ORG_ID = "org-1";
const TRIP_ID = "trip-1";

const MS_HOUR = 60 * 60 * 1000;
const MS_DAY = 24 * MS_HOUR;

function mockOrgData(
	trips: { id: string }[],
	calendars: unknown[] = [],
	bookings: unknown[] = [],
) {
	prismaMock.trip.findMany.mockResolvedValue(trips as any);
	prismaMock.tripCalendar.findMany.mockResolvedValue(calendars as any);
	prismaMock.booking.findMany.mockResolvedValue(bookings as any);
	(prismaMock.tripView.groupBy as any).mockResolvedValue([]);
}

const nowMs = Date.now();

const calendar = (id: string, overrides: Record<string, unknown>) => ({
	id,
	tripId: TRIP_ID,
	startingDate: new Date(nowMs + 10 * MS_DAY),
	endingDate: new Date(nowMs + 13 * MS_DAY),
	places: 10,
	status: "ACTIVE",
	...overrides,
});

const booking = (calendarId: string, overrides: Record<string, unknown>) => ({
	calendarId,
	status: "CONFIRMED",
	totalParticipants: 1,
	totalAmount: 100,
	...overrides,
});

beforeEach(() => {
	vi.clearAllMocks();
});

async function getSingle(): Promise<TripDashboardStats> {
	const result = await TripStatsService.getByOrganization(ORG_ID);
	expect(result).toHaveLength(1);
	const stats = result[0];
	if (!stats) throw new Error("expected exactly one stats row");
	return stats;
}

// ─── Empty trip ───────────────────────────────────────────────────────────────

describe("TripStatsService.getByOrganization", () => {
	it("returns zero-filled stats for a trip with no calendars and no bookings", async () => {
		mockOrgData([{ id: TRIP_ID }]);

		const stats = await getSingle();

		expect(stats).toEqual({
			tripId: TRIP_ID,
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
			views: { total: 0, uniqueVisitors: 0 },
		} satisfies TripDashboardStats);
	});

	it("returns an empty array when the organization has no trips", async () => {
		prismaMock.trip.findMany.mockResolvedValue([]);

		const result = await TripStatsService.getByOrganization(ORG_ID);

		expect(result).toEqual([]);
	});

	it("excludes archived trips by default and includes them when requested", async () => {
		mockOrgData([{ id: TRIP_ID }]);

		await TripStatsService.getByOrganization(ORG_ID);
		expect(prismaMock.trip.findMany).toHaveBeenNthCalledWith(1, {
			where: {
				organizationId: ORG_ID,
				status: { not: "ARCHIVED" },
			},
			select: { id: true },
		});

		await TripStatsService.getByOrganization(ORG_ID, true);
		expect(prismaMock.trip.findMany).toHaveBeenNthCalledWith(2, {
			where: {
				organizationId: ORG_ID,
				status: undefined,
			},
			select: { id: true },
		});
	});
});

// ─── Calendar statuses & capacity ─────────────────────────────────────────────

describe("calendar aggregation", () => {
	it("counts active, full, and cancelled calendars and computes capacity", async () => {
		mockOrgData(
			[{ id: TRIP_ID }],
			[
				calendar("cal-active", {}),
				calendar("cal-full", { status: "FULL", places: 5 }),
				calendar("cal-cancel", { status: "CANCELLED", places: 8 }),
			],
		);

		const stats = await getSingle();

		expect(stats.calendars).toEqual({
			total: 3,
			active: 1,
			full: 1,
			cancelled: 1,
			capacity: 15,
			bookedSeats: 0,
			remainingSeats: 15,
			health: {
				activeDates: 1,
				fullDates: 1,
				cancelledDates: 1,
				remainingCapacity: 15,
			},
		});
	});
});

// ─── Mixed booking statuses ───────────────────────────────────────────────────

describe("booking aggregation", () => {
	it("groups bookings/participants/revenue by status across calendars", async () => {
		mockOrgData(
			[{ id: TRIP_ID }],
			[
				calendar("cal-active", {}),
				calendar("cal-full", { status: "FULL", places: 5 }),
				calendar("cal-cancel", { status: "CANCELLED", places: 8 }),
			],
			[
				booking("cal-active", {
					status: "PENDING",
					totalParticipants: 2,
					totalAmount: 200,
				}),
				booking("cal-active", {
					status: "CONFIRMED",
					totalParticipants: 3,
					totalAmount: 350.5,
				}),
				booking("cal-active", {
					status: "CONFIRMED",
					totalParticipants: 1,
					totalAmount: 100,
				}),
				booking("cal-full", {
					status: "CONFIRMED",
					totalParticipants: 2,
					totalAmount: 250,
				}),
				booking("cal-full", {
					status: "REJECTED",
					totalParticipants: 1,
					totalAmount: 90,
				}),
				booking("cal-cancel", {
					status: "CANCELLED",
					totalParticipants: 4,
					totalAmount: 400,
				}),
			],
		);

		const stats = await getSingle();

		expect(stats.bookings).toEqual({
			total: 6,
			pending: 1,
			confirmed: 3,
			cancelled: 1,
			rejected: 1,
		});
		expect(stats.participants).toEqual({ total: 13, pending: 2, confirmed: 6 });

		// Confirmed revenue excludes pending, cancelled, and rejected amounts.
		expect(stats.revenue.confirmed).toBe("700.5");
		expect(stats.revenue.pending).toBe("200");
		expect(stats.revenue.cancelled).toBe("400");
		expect(stats.revenue.rejected).toBe("90");
		expect(stats.revenue.total).toBe("1390.5");

		// Capacity excludes cancelled dates; booked seats count confirmed bookings
		// only on non-cancelled calendars (2 confirmed bookings on cal-full included).
		expect(stats.calendars.bookedSeats).toBe(6);
		expect(stats.calendars.remainingSeats).toBe(9);
		expect(stats.calendars.health).toEqual({
			activeDates: 1,
			fullDates: 1,
			cancelledDates: 1,
			remainingCapacity: 9,
		});
	});

	it("ignores bookings whose calendar is not in the trip set", async () => {
		mockOrgData(
			[{ id: TRIP_ID }],
			[calendar("cal-active", {})],
			[booking("cal-ghost", {})],
		);

		const stats = await getSingle();

		expect(stats.bookings.total).toBe(0);
		expect(stats.revenue.total).toBe("0");
	});
});

// ─── Views & visitors ─────────────────────────────────────────────────────────

describe("view aggregation", () => {
	function mockViewGroups(
		viewTotals: { tripId: string; _count: { _all: number } }[],
		identities: {
			tripId: string;
			sessionId: string | null;
			ipHash: string | null;
		}[],
	) {
		(prismaMock.tripView.groupBy as any)
			.mockResolvedValueOnce(viewTotals)
			.mockResolvedValueOnce(identities);
	}

	it("counts total views and unique visitors per trip", async () => {
		mockOrgData([{ id: TRIP_ID }]);
		mockViewGroups(
			[{ tripId: TRIP_ID, _count: { _all: 7 } }],
			[
				{ tripId: TRIP_ID, sessionId: "sess-a", ipHash: "h1" },
				{ tripId: TRIP_ID, sessionId: "sess-b", ipHash: "h2" },
				{ tripId: TRIP_ID, sessionId: null, ipHash: "h3" },
			],
		);

		const stats = await getSingle();

		expect(stats.views.total).toBe(7);
		expect(stats.views.uniqueVisitors).toBe(3);
	});

	it("treats each distinct identity combo as one visitor", async () => {
		mockOrgData([{ id: TRIP_ID }]);
		mockViewGroups(
			[{ tripId: TRIP_ID, _count: { _all: 2 } }],
			[
				{ tripId: TRIP_ID, sessionId: "sess-x", ipHash: "h1" },
				// Same hashed ip but no session id — still a separate identity combo.
				{ tripId: TRIP_ID, sessionId: null, ipHash: "h1" },
			],
		);

		const stats = await getSingle();

		expect(stats.views.total).toBe(2);
		expect(stats.views.uniqueVisitors).toBe(2);
	});

	it("scopes the view queries to the org's trips", async () => {
		mockOrgData([{ id: TRIP_ID }], [], []);

		await TripStatsService.getByOrganization(ORG_ID);

		expect(prismaMock.tripView.groupBy).toHaveBeenCalledWith(
			expect.objectContaining({
				by: ["tripId"],
				where: { tripId: { in: [TRIP_ID] } },
			}),
		);
		expect(prismaMock.tripView.groupBy).toHaveBeenCalledWith(
			expect.objectContaining({
				by: ["tripId", "sessionId", "ipHash"],
				where: { tripId: { in: [TRIP_ID] } },
			}),
		);
	});
});

// ─── Departure timing ─────────────────────────────────────────────────────────

describe("next departure computation", () => {
	it("picks the earliest upcoming non-cancelled departure", async () => {
		mockOrgData(
			[{ id: TRIP_ID }],
			[
				calendar("cal-late", { startingDate: new Date(nowMs + 20 * MS_DAY) }),
				calendar("cal-soon", { startingDate: new Date(nowMs + 1 * MS_DAY) }),
				calendar("cal-cancel", {
					status: "CANCELLED",
					startingDate: new Date(nowMs + 1 * MS_DAY),
				}),
			],
		);

		const stats = await getSingle();

		expect(stats.nextDeparture.calendarId).toBe("cal-soon");
		expect(stats.nextDeparture.isRunning).toBe(false);
		expect(stats.nextDeparture.startsInMs).toBeGreaterThan(0);
		expect(stats.nextDeparture.startsInMs).toBeLessThan(MS_DAY + 60_000);
		expect(stats.nextDeparture.endsInMs).toBeNull();
		expect(stats.nextDeparture.startsAt).toBe(
			new Date(nowMs + MS_DAY).toISOString(),
		);
	});

	it("marks an upcoming FULL date as full", async () => {
		mockOrgData([{ id: TRIP_ID }], [calendar("cal-full", { status: "FULL" })]);

		const stats = await getSingle();

		expect(stats.nextDeparture.calendarId).toBe("cal-full");
		expect(stats.nextDeparture.isFull).toBe(true);
	});

	it("reports the running departure with time to end", async () => {
		mockOrgData(
			[{ id: TRIP_ID }],
			[
				calendar("cal-running", {
					startingDate: new Date(nowMs - MS_HOUR),
					endingDate: new Date(nowMs + 2 * MS_HOUR),
				}),
			],
		);

		const stats = await getSingle();

		expect(stats.nextDeparture.calendarId).toBe("cal-running");
		expect(stats.nextDeparture.isRunning).toBe(true);
		expect(stats.nextDeparture.startsInMs).toBeNull();
		expect(stats.nextDeparture.endsInMs).toBeGreaterThan(MS_HOUR);
		expect(stats.nextDeparture.endsInMs).toBeLessThan(2 * MS_HOUR + 60_000);
	});

	it("returns nulls when every departure has already ended", async () => {
		mockOrgData(
			[{ id: TRIP_ID }],
			[
				calendar("cal-ended", {
					startingDate: new Date(nowMs - 3 * MS_DAY),
					endingDate: new Date(nowMs - MS_DAY),
				}),
			],
		);

		const stats = await getSingle();

		expect(stats.nextDeparture).toEqual({
			calendarId: null,
			startsAt: null,
			endsAt: null,
			startsInMs: null,
			endsInMs: null,
			isRunning: false,
			isFull: false,
		});
	});
});

// ─── Organization isolation ───────────────────────────────────────────────────

describe("organization isolation", () => {
	it("scopes trip and booking queries to the organization", async () => {
		mockOrgData([{ id: TRIP_ID }], [], []);

		await TripStatsService.getByOrganization(ORG_ID);

		expect(prismaMock.trip.findMany).toHaveBeenCalledWith(
			expect.objectContaining({
				where: expect.objectContaining({ organizationId: ORG_ID }),
			}),
		);
		expect(prismaMock.booking.findMany).toHaveBeenCalledWith(
			expect.objectContaining({
				where: expect.objectContaining({
					calendar: expect.objectContaining({
						trip: expect.objectContaining({ organizationId: ORG_ID }),
					}),
				}),
			}),
		);
		expect(prismaMock.tripCalendar.findMany).toHaveBeenCalledWith(
			expect.objectContaining({
				where: expect.objectContaining({
					tripId: { in: [TRIP_ID] },
				}),
			}),
		);
	});
});

// ─── Calendar overview ────────────────────────────────────────────────────────

describe("TripStatsService.getCalendarOverview", () => {
	function overviewCalendar(
		id: string,
		overrides: Record<string, unknown> = {},
	) {
		return {
			id,
			startingDate: new Date(nowMs + 10 * MS_DAY),
			endingDate: new Date(nowMs + 13 * MS_DAY),
			places: 10,
			trip: { id: TRIP_ID, title: "Trip 1" },
			bookings: [] as {
				status: BookingStatus;
				totalParticipants: number;
				totalAmount: Prisma.Decimal;
			}[],
			...overrides,
		} as any;
	}

	it("returns one row per calendar, marking active vs next", async () => {
		prismaMock.tripCalendar.findMany.mockResolvedValue([
			overviewCalendar("cal-active", {
				startingDate: new Date(nowMs - MS_HOUR),
				endingDate: new Date(nowMs + MS_DAY),
				bookings: [
					{
						status: BookingStatus.CONFIRMED,
						totalParticipants: 3,
						totalAmount: new Prisma.Decimal("99.50"),
					},
				],
			}),
			overviewCalendar("cal-next", {
				startingDate: new Date(nowMs + 2 * MS_DAY),
				endingDate: new Date(nowMs + 4 * MS_DAY),
				bookings: [
					{
						status: BookingStatus.CONFIRMED,
						totalParticipants: 1,
						totalAmount: new Prisma.Decimal("45.00"),
					},
					{
						status: BookingStatus.CONFIRMED,
						totalParticipants: 2,
						totalAmount: new Prisma.Decimal("60.00"),
					},
				],
			}),
		]);

		const result = await TripStatsService.getCalendarOverview(ORG_ID);

		expect(result).toHaveLength(2);
		for (const row of result) {
			expect(row?.tripId).toBe(TRIP_ID);
			expect(row?.tripTitle).toBe("Trip 1");
		}

		expect(result[0]?.activeCalendar).toMatchObject({
			calendarId: "cal-active",
			capacity: 10,
			bookedSeats: 3,
			remainingSeats: 7,
			confirmedBookings: 1,
			totalBookings: 1,
			pendingBookings: 0,
			canceledBookings: 0,
			confirmedRevenue: 99.5,
			isFull: false,
		});

		expect(result[1]?.nextCalendar).toMatchObject({
			calendarId: "cal-next",
			capacity: 10,
			bookedSeats: 3,
			remainingSeats: 7,
			confirmedBookings: 2,
			totalBookings: 2,
			pendingBookings: 0,
			canceledBookings: 0,
			confirmedRevenue: 105,
			isFull: false,
		});
	});

	it("marks a full next calendar and excludes cancelled dates", async () => {
		prismaMock.tripCalendar.findMany.mockResolvedValue([
			overviewCalendar("cal-full", {
				status: "FULL",
				startingDate: new Date(nowMs + MS_DAY),
				places: 2,
				bookings: [
					{
						status: BookingStatus.CONFIRMED,
						totalParticipants: 1,
						totalAmount: new Prisma.Decimal("50.00"),
					},
					{
						status: BookingStatus.CONFIRMED,
						totalParticipants: 1,
						totalAmount: new Prisma.Decimal("50.00"),
					},
				],
			}),
			overviewCalendar("cal-cancel", {
				status: "CANCELLED",
				startingDate: new Date(nowMs + MS_DAY),
			}),
		]);

		const result = await TripStatsService.getCalendarOverview(ORG_ID);

		expect(result).toHaveLength(1);
		expect(result[0]?.nextCalendar?.calendarId).toBe("cal-full");
		expect(result[0]?.nextCalendar?.isFull).toBe(true);
		expect(result[0]?.nextCalendar?.remainingSeats).toBe(0);
	});

	it("breaks booking metrics down by status and only accrues confirmed revenue", async () => {
		prismaMock.tripCalendar.findMany.mockResolvedValue([
			overviewCalendar("cal-metrics", {
				startingDate: new Date(nowMs + 2 * MS_DAY),
				endingDate: new Date(nowMs + 4 * MS_DAY),
				bookings: [
					{
						status: BookingStatus.CONFIRMED,
						totalParticipants: 2,
						totalAmount: new Prisma.Decimal("100.00"),
					},
					{
						status: BookingStatus.CONFIRMED,
						totalParticipants: 1,
						totalAmount: new Prisma.Decimal("45.50"),
					},
					{
						status: BookingStatus.PENDING,
						totalParticipants: 4,
						totalAmount: new Prisma.Decimal("120.00"),
					},
					{
						status: BookingStatus.CANCELLED,
						totalParticipants: 1,
						totalAmount: new Prisma.Decimal("80.00"),
					},
				],
			}),
		]);

		const result = await TripStatsService.getCalendarOverview(ORG_ID);

		expect(result[0]?.nextCalendar).toMatchObject({
			confirmedBookings: 2,
			pendingBookings: 1,
			canceledBookings: 1,
			totalBookings: 4,
			confirmedRevenue: 145.5,
			bookedSeats: 3,
			remainingSeats: 7,
		});
	});

	it("omits trips with neither an active nor upcoming calendar", async () => {
		prismaMock.tripCalendar.findMany.mockResolvedValue([
			overviewCalendar("cal-past", {
				startingDate: new Date(nowMs - 4 * MS_DAY),
				endingDate: new Date(nowMs - 2 * MS_DAY),
			}),
		]);

		const result = await TripStatsService.getCalendarOverview(ORG_ID);

		expect(result).toEqual([]);
	});

	it("scopes the calendar query to non-archived trips and non-cancelled calendars", async () => {
		prismaMock.tripCalendar.findMany.mockResolvedValue([]);

		await TripStatsService.getCalendarOverview(ORG_ID);

		expect(prismaMock.tripCalendar.findMany).toHaveBeenCalledWith(
			expect.objectContaining({
				where: expect.objectContaining({
					trip: expect.objectContaining({
						organizationId: ORG_ID,
						status: { not: "ARCHIVED" },
					}),
					status: { not: "CANCELLED" },
				}),
			}),
		);
	});
});
