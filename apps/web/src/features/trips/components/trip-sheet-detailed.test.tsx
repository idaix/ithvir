import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import type { TripStats, TripSummary } from "../type";
import {
	EmptyStatsState,
	formatBookingDate,
	formatStartsIn,
	ReadinessChecklist,
	StatsOverview,
} from "./trip-sheet-detailed";

const makeTrip = (overrides: Partial<TripSummary> = {}): TripSummary => ({
	id: "trip-1",
	title: "Sahara Expedition",
	description: "A desert journey",
	slug: "sahara-expedition",
	slugLocked: false,
	status: "DRAFT",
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
		total: 2,
		active: 1,
		full: 1,
		cancelled: 0,
		capacity: 24,
		bookedSeats: 18,
		remainingSeats: 6,
	},
	nextDeparture: {
		calendarId: "cal-2",
		startsAt: new Date("2026-09-01T00:00:00Z").toISOString(),
		endsAt: new Date("2026-09-04T00:00:00Z").toISOString(),
		startsInMs: 4 * 86_400_000,
		endsInMs: null,
		isRunning: false,
		isFull: false,
	},
	...overrides,
});

describe("formatStartsIn", () => {
	it("formats hours for sub-day durations", () => {
		expect(formatStartsIn(5 * 3_600_000)).toBe("5h");
	});

	it("formats days for multi-day durations", () => {
		expect(formatStartsIn(4 * 86_400_000)).toBe("4d");
	});

	it("returns null for missing offsets", () => {
		expect(formatStartsIn(null)).toBeNull();
		expect(formatStartsIn(undefined)).toBeNull();
	});
});

describe("formatBookingDate", () => {
	it("formats an ISO date", () => {
		expect(formatBookingDate("2026-09-01T00:00:00Z")).toMatch(/Sep 1/);
	});

	it("returns null for missing dates", () => {
		expect(formatBookingDate(null)).toBeNull();
	});
});

describe("ReadinessChecklist (draft / unpublished)", () => {
	it("shows all items as missing for a bare draft", () => {
		render(<ReadinessChecklist trip={makeTrip()} />);

		expect(screen.getByText("Publish readiness")).toBeTruthy();
		expect(screen.getByText("0/4")).toBeTruthy();
		expect(screen.getByText("Cover image")).toBeTruthy();
		expect(screen.getByText("Destinations")).toBeTruthy();
		expect(screen.getByText("Pricing")).toBeTruthy();
		expect(screen.getByText("Departure dates")).toBeTruthy();
	});

	it("marks items ready and updates the count when present", () => {
		const readyTrip = makeTrip({
			medias: [
				{
					id: "m1",
					tripId: "trip-1",
					alt: null,
					type: "IMAGE",
					url: "https://x",
					order: 0,
					createdAt: "2026-01-01T00:00:00.000Z",
					updatedAt: "2026-01-01T00:00:00.000Z",
				},
			],
			locations: {
				MEETING_POINT: [],
				DROP_OFF_POINT: [],
				DESTINATION: [
					{
						id: "tl1",
						tripId: "trip-1",
						name: "",
						description: null,
						locationId: "loc1",
						order: 0,
						type: "DESTINATION",
						time: null,
						location: {
							id: "loc1",
							city: "Tamanrasset",
							address: null,
							country: "DZ",
							longitude: "5.5",
							latitude: "22.7",
						},
					},
				],
			},
			prices: [
				{
					id: "p1",
					tripId: "trip-1",
					name: "Adult",
					price: "5000",
					minAge: null,
					maxAge: null,
				},
			],
			calendars: [
				{
					id: "cal-1",
					tripId: "trip-1",
					startingDate: "2026-10-01T00:00:00Z",
					endingDate: "2026-10-04T00:00:00Z",
					places: 10,
					activityStartTime: null,
					activityEndTime: null,
					status: "ACTIVE",
					createdAt: "2026-01-01T00:00:00.000Z",
					updatedAt: "2026-01-01T00:00:00.000Z",
				},
			],
		});

		render(<ReadinessChecklist trip={readyTrip} />);

		expect(screen.getByText("4/4")).toBeTruthy();
		expect(screen.getByText(/Everything's in place/)).toBeTruthy();
	});
});

describe("EmptyStatsState (published, no records)", () => {
	const emptyStats = () =>
		makeStats({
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
		});

	it("shows a no-bookings message with zero values", () => {
		render(
			<EmptyStatsState
				trip={makeTrip({ status: "PUBLISHED" })}
				stats={emptyStats()}
				onPreview={() => {}}
			/>,
		);

		expect(screen.getByText("No bookings yet")).toBeTruthy();
		expect(screen.getByText(/DZD\s*0/i)).toBeTruthy();
		expect(screen.getAllByText("0").length).toBeGreaterThan(0);
	});

	it("shows share action for the public page", () => {
		render(
			<EmptyStatsState
				trip={makeTrip({ status: "PUBLISHED" })}
				stats={emptyStats()}
				onPreview={() => {}}
			/>,
		);

		expect(screen.getByText("View public page")).toBeTruthy();
		expect(screen.getByText("Share")).toBeTruthy();
	});
});

describe("StatsOverview (published, with records)", () => {
	it("shows revenue, seats, bookings and breakdowns", () => {
		render(
			<StatsOverview
				stats={makeStats()}
				trip={makeTrip({ status: "PUBLISHED" })}
			/>,
		);

		expect(screen.getByText("Confirmed revenue")).toBeTruthy();
		expect(screen.getByText(/DZD\s*7,200/i)).toBeTruthy();
		expect(screen.getByText(/18 \/ 24/)).toBeTruthy();
		expect(screen.getByText("Bookings")).toBeTruthy();
		expect(screen.getByText("15")).toBeTruthy();
		expect(screen.getByText("1 active")).toBeTruthy();
		expect(screen.getByText("1 full")).toBeTruthy();
	});

	it("renders running departure timing", () => {
		const running = makeStats({
			nextDeparture: {
				calendarId: "cal-1",
				startsAt: new Date("2026-08-01T00:00:00Z").toISOString(),
				endsAt: new Date("2026-08-04T00:00:00Z").toISOString(),
				startsInMs: null,
				endsInMs: 86_400_000,
				isRunning: true,
				isFull: true,
			},
		});

		render(
			<StatsOverview
				stats={running}
				trip={makeTrip({ status: "PUBLISHED" })}
			/>,
		);

		expect(screen.getByText("Running now")).toBeTruthy();
		expect(screen.getByText(/ends in 1d/)).toBeTruthy();
		expect(screen.getByText("Full")).toBeTruthy();
	});

	it("shows a pending action hint when there are pending bookings", () => {
		const pending = makeStats({
			bookings: {
				total: 4,
				pending: 2,
				confirmed: 2,
				cancelled: 0,
				rejected: 0,
			},
		});

		render(
			<StatsOverview
				stats={pending}
				trip={makeTrip({ status: "PUBLISHED" })}
			/>,
		);

		expect(screen.getByText(/2 pending bookings need attention/)).toBeTruthy();
	});
});
