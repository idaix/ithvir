import { beforeEach, describe, expect, it, vi } from "vitest";

// Mock the entire service — router tests only verify delegation
vi.mock("../services/trip.service", () => ({
	TripService: {
		getByOrganization: vi.fn(),
		getByTripId: vi.fn(),
		createByTitle: vi.fn(),
		update: vi.fn(),
		upsertItinerary: vi.fn(),
		deleteItinerary: vi.fn(),
		upsertPrices: vi.fn(),
		createMediaPresignedUrl: vi.fn(),
		upsertMedias: vi.fn(),
	},
	TripAddonService: {
		upsert: vi.fn(),
		delete: vi.fn(),
	},
	TripPreviewService: {
		generateToken: vi.fn(),
	},
}));

vi.mock("../services/trip-stats.service", () => ({
	TripStatsService: {
		getByOrganization: vi.fn(),
	},
}));

vi.mock("../services/trip-view.service", () => ({
	TripViewService: {
		record: vi.fn(),
	},
}));

import { TripService } from "../services/trip.service";
import { TripStatsService } from "../services/trip-stats.service";
import { TripViewService } from "../services/trip-view.service";
import "../test/prisma-mock";
import { createCallerFactory } from "..";
import { prismaMock } from "../test/prisma-mock";
import type { TripDashboardStats } from "../types/trip-stats";
import { tripRouter } from "./trip.router";

// ─── Caller setup ─────────────────────────────────────────────────────────────

const ORG_ID = "org-1";
const TRIP_ID = "trip-1";

// Helper: build a tRPC caller with a fake session
// after
function makeCaller(organizationId: string | null = ORG_ID) {
	const createCaller = createCallerFactory(tripRouter);
	return createCaller({
		session: {
			user: { id: "user-1" }, // satisfies isAuthed middleware
			session: {
				activeOrganizationId: organizationId,
				isMember: true, // unused by organizationProcedure; kept for shape parity
			},
		},
	} as any);
}

const authedCaller = makeCaller(ORG_ID);
const noOrgCaller = makeCaller(null);

// Public callers — no session required (visitors)
const visitorCaller = createCallerFactory(tripRouter)({
	request: { ip: "203.0.113.7", userAgent: "Chrome/120" },
} as any);

beforeEach(() => {
	vi.clearAllMocks();
	prismaMock.member.findFirst.mockResolvedValue({ role: "owner" } as any);
});

// ─── getByOrganization ────────────────────────────────────────────────────────

describe("tripRouter.getByOrganization", () => {
	it("throws FORBIDDEN when no active organization", async () => {
		await expect(noOrgCaller.getByOrganization()).rejects.toMatchObject({
			code: "FORBIDDEN",
		});
		expect(TripService.getByOrganization).not.toHaveBeenCalled();
	});

	it("delegates to TripService.getByOrganization with the org id", async () => {
		vi.mocked(TripService.getByOrganization).mockResolvedValue([]);

		await authedCaller.getByOrganization();

		expect(TripService.getByOrganization).toHaveBeenCalledWith(ORG_ID);
	});
});

// ─── getDashboardStats ────────────────────────────────────────────────────────

describe("tripRouter.getDashboardStats", () => {
	it("throws FORBIDDEN when no active organization", async () => {
		await expect(noOrgCaller.getDashboardStats()).rejects.toMatchObject({
			code: "FORBIDDEN",
		});
		expect(TripStatsService.getByOrganization).not.toHaveBeenCalled();
	});

	it("delegates to TripStatsService.getByOrganization with the org id", async () => {
		vi.mocked(TripStatsService.getByOrganization).mockResolvedValue([]);

		await authedCaller.getDashboardStats();

		expect(TripStatsService.getByOrganization).toHaveBeenCalledWith(ORG_ID);
	});

	it("returns stats for the current organization", async () => {
		const stats: TripDashboardStats[] = [
			{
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
				views: { total: 0, uniqueVisitors: 0 },
			},
		];
		vi.mocked(TripStatsService.getByOrganization).mockResolvedValue(stats);

		const result = await authedCaller.getDashboardStats();

		expect(result).toEqual(stats);
	});
});

// ─── getByTripId ──────────────────────────────────────────────────────────────────

describe("tripRouter.getByTripId", () => {
	it("throws FORBIDDEN when no active organization", async () => {
		await expect(
			noOrgCaller.getByTripId({ id: TRIP_ID }),
		).rejects.toMatchObject({
			code: "FORBIDDEN",
		});
		expect(TripService.getByTripId).not.toHaveBeenCalled();
	});

	it("delegates to TripService.getByTripId with the input id and org id", async () => {
		vi.mocked(TripService.getByTripId).mockResolvedValue(null);

		await authedCaller.getByTripId({ id: TRIP_ID });

		expect(TripService.getByTripId).toHaveBeenCalledWith(TRIP_ID, ORG_ID);
	});
});

// ─── createByTitle ────────────────────────────────────────────────────────────

describe("tripRouter.createByTitle", () => {
	it("throws FORBIDDEN when no active organization", async () => {
		await expect(
			noOrgCaller.createByTitle({ title: "My Trip" }),
		).rejects.toMatchObject({ code: "FORBIDDEN" });
		expect(TripService.createByTitle).not.toHaveBeenCalled();
	});

	it("delegates to TripService.createByTitle with title and org id", async () => {
		vi.mocked(TripService.createByTitle).mockResolvedValue({
			id: TRIP_ID,
		} as any);

		await authedCaller.createByTitle({ title: "My Trip" });

		expect(TripService.createByTitle).toHaveBeenCalledWith("My Trip", ORG_ID);
	});
});

// ─── update ───────────────────────────────────────────────────────────────────

describe("tripRouter.update", () => {
	it("delegates to TripService.update with full input and org id", async () => {
		vi.mocked(TripService.update).mockResolvedValue({ id: TRIP_ID } as any);

		await authedCaller.update({ id: TRIP_ID, title: "New Title" });

		expect(TripService.update).toHaveBeenCalledWith(
			{ id: TRIP_ID, title: "New Title" },
			ORG_ID,
		);
	});
});

// ─── deleteItinerary ──────────────────────────────────────────────────────────

describe("tripRouter.deleteItinerary", () => {
	it("delegates to TripService.deleteItinerary with id and org id", async () => {
		vi.mocked(TripService.deleteItinerary).mockResolvedValue({} as any);

		await authedCaller.deleteItinerary({ id: "itin-1" });

		expect(TripService.deleteItinerary).toHaveBeenCalledWith("itin-1", ORG_ID);
	});
});

// ─── upsertPrices ─────────────────────────────────────────────────────────────

describe("tripRouter.upsertPrices", () => {
	it("delegates to TripService.upsertPrices with full input and org id", async () => {
		vi.mocked(TripService.upsertPrices).mockResolvedValue({ success: true });

		await authedCaller.upsertPrices({
			tripId: TRIP_ID,
			prices: [{ name: "Adult", price: 50, minAge: 18, maxAge: null }],
		});

		expect(TripService.upsertPrices).toHaveBeenCalledWith(
			{
				tripId: TRIP_ID,
				prices: [{ name: "Adult", price: 50, minAge: 18, maxAge: null }],
			},
			ORG_ID,
		);
	});
});

// ─── recordView ───────────────────────────────────────────────────────────────

describe("tripRouter.recordView", () => {
	it("delegates to TripViewService.record with slug, identity, and request info", async () => {
		vi.mocked(TripViewService.record).mockResolvedValue({ recorded: true });

		const result = await visitorCaller.recordView({
			organizationSlug: "org-slug",
			tripSlug: "trip-slug",
			sessionId: "sess-1",
			referrer: "https://example.com",
		});

		expect(result).toEqual({ recorded: true });
		expect(TripViewService.record).toHaveBeenCalledWith({
			organizationSlug: "org-slug",
			tripSlug: "trip-slug",
			sessionId: "sess-1",
			referrer: "https://example.com",
			ip: "203.0.113.7",
			userAgent: "Chrome/120",
		});
	});

	it("works without a session and forwards visitor metadata", async () => {
		const noSessionCaller = createCallerFactory(tripRouter)({
			request: { ip: null, userAgent: null },
		} as any);

		await noSessionCaller.recordView({
			organizationSlug: "org-slug",
			tripSlug: "trip-slug",
		});

		expect(TripViewService.record).toHaveBeenCalledWith({
			organizationSlug: "org-slug",
			tripSlug: "trip-slug",
			sessionId: undefined,
			referrer: undefined,
			ip: null,
			userAgent: null,
		});
	});
});
