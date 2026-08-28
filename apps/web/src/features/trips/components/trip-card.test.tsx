import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import type { TripStats, TripSummary, TripSummaryWithStats } from "../type";
import TripCard from "./trip-card";

const makeTrip = (overrides: Partial<TripSummary> = {}): TripSummary => ({
	id: "trip-1",
	title: "Sahara Expedition",
	description: "A desert journey",
	slug: "sahara-expedition",
	slugLocked: false,
	status: "PUBLISHED",
	pricingMode: "BASIC",
	numberOfDays: 4,
	included: null,
	excluded: null,
	publishedAt: null,
	qrCodeUrl: null,
	createdAt: "2026-01-01T00:00:00.000Z",
	updatedAt: "2026-01-01T00:00:00.000Z",
	organizationId: "org-1",
	organization: {
		id: "org-1",
		name: "Sahara Co",
		slug: "sahara-co",
		logo: null,
		createdAt: "2026-01-01T00:00:00.000Z",
		metadata: null,
		locationId: null,
	},
	locations: {
		MEETING_POINT: [],
		DROP_OFF_POINT: [],
		DESTINATION: [],
	},
	prices: [],
	addons: [],
	medias: [],
	calendars: [],
	...overrides,
});

const makeStats = (overrides: Partial<TripStats> = {}): TripStats => ({
	tripId: "trip-1",
	bookings: {
		total: 15,
		pending: 3,
		confirmed: 12,
		cancelled: 0,
		rejected: 0,
	},
	participants: { total: 21, pending: 3, confirmed: 18 },
	revenue: {
		total: "9000",
		pending: "1800",
		confirmed: "7200",
		cancelled: "0",
		rejected: "0",
	},
	calendars: {
		total: 1,
		active: 1,
		full: 0,
		cancelled: 0,
		capacity: 24,
		bookedSeats: 18,
		remainingSeats: 6,
	},
	nextDeparture: {
		calendarId: "cal-1",
		startsAt: new Date("2026-09-01").toISOString(),
		endsAt: new Date("2026-09-04").toISOString(),
		startsInMs: null,
		endsInMs: 86400000,
		isRunning: true,
		isFull: false,
	},
	...overrides,
});

describe("TripCard", () => {
	it("renders a trip while stats are still loading", () => {
		render(<TripCard data={makeTrip()} />);

		expect(screen.getByText("Sahara Expedition")).toBeTruthy();
		expect(screen.getByText("Published")).toBeTruthy();
		expect(screen.getByText(/No destinations yet/)).toBeTruthy();
	});

	it("renders a trip with no stats payload (stats missing)", () => {
		render(<TripCard data={makeTrip()} />);

		expect(screen.getByText("Sahara Expedition")).toBeTruthy();
	});

	it("renders a trip once stats are available", () => {
		const tripWithStats: TripSummaryWithStats = {
			...makeTrip(),
			stats: makeStats(),
		};

		render(<TripCard data={tripWithStats} />);

		expect(screen.getByText("Sahara Expedition")).toBeTruthy();
		expect(screen.getByText("Published")).toBeTruthy();
		expect(screen.getByText("18 / 24 seats")).toBeTruthy();
		expect(screen.getByText("12 confirmed · 3 pending")).toBeTruthy();
	});

	it("renders a published trip with no records as having no dates", () => {
		const noRecords: TripSummaryWithStats = {
			...makeTrip(),
			stats: makeStats({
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
			}),
		};

		render(<TripCard data={noRecords} />);

		expect(screen.getAllByText("No dates").length).toBeGreaterThan(0);
	});

	it("renders upcoming departure and pending booking signals", () => {
		const upcoming: TripSummaryWithStats = {
			...makeTrip(),
			stats: makeStats({
				nextDeparture: {
					calendarId: "cal-1",
					startsAt: new Date("2026-09-01").toISOString(),
					endsAt: new Date("2026-09-04").toISOString(),
					startsInMs: 4 * 86_400_000,
					endsInMs: null,
					isRunning: false,
					isFull: false,
				},
			}),
		};

		render(<TripCard data={upcoming} />);

		expect(screen.getByText("Starts in 4 days")).toBeTruthy();
		expect(screen.getByText("12 confirmed · 3 pending")).toBeTruthy();
		expect(screen.getByText("3 pending")).toBeTruthy();
	});

	it("renders a full running departure with a Full alert", () => {
		const departing: TripSummaryWithStats = {
			...makeTrip(),
			stats: makeStats({
				calendars: {
					total: 1,
					active: 0,
					full: 1,
					cancelled: 0,
					capacity: 18,
					bookedSeats: 18,
					remainingSeats: 0,
				},
				nextDeparture: {
					calendarId: "cal-1",
					startsAt: new Date("2026-08-01").toISOString(),
					endsAt: new Date("2026-08-04").toISOString(),
					startsInMs: null,
					endsInMs: 86_400_000,
					isRunning: true,
					isFull: true,
				},
			}),
		};

		render(<TripCard data={departing} />);

		expect(screen.getByText("Running now")).toBeTruthy();
		expect(screen.getByText("Full")).toBeTruthy();
		expect(screen.getByText("18 / 18 seats")).toBeTruthy();
	});
});
