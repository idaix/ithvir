import { beforeEach, describe, expect, it, vi } from "vitest";

import "../test/prisma-mock";
import {
	BookingSource,
	BookingStatus,
	CalendarStatus,
	Prisma,
	TripStatus,
} from "@ithvir/db";
import { prismaMock } from "../test/prisma-mock";
import { BookingService } from "./booking.service";

const CALENDAR_ID = "cal-123";
const BOOKING_ID = "book-456";
const ORG_ID = "org-789";

const mockCalendar = {
	id: CALENDAR_ID,
	tripId: "trip-1",
	startingDate: new Date(Date.now() + 24 * 60 * 60 * 1000 * 2), // 2 days in future
	endingDate: new Date(Date.now() + 24 * 60 * 60 * 1000 * 5),
	places: 10,
	status: CalendarStatus.ACTIVE,
	trip: {
		id: "trip-1",
		organizationId: ORG_ID,
		prices: [
			{ id: "p-adult", name: "Adult", price: 100 },
			{ id: "p-child", name: "Child", price: 50 },
		],
		addons: [{ id: "a-lunch", label: "Lunch", price: 15 }],
	},
};

const mockBooking = {
	id: BOOKING_ID,
	calendarId: CALENDAR_ID,
	fullName: "Alice Smith",
	phone: "+12345678",
	email: "alice@example.com",
	status: BookingStatus.PENDING,
	totalParticipants: 2,
	totalAmount: new Prisma.Decimal(200),
	createdAt: new Date(),
	updatedAt: new Date(),
	calendar: {
		id: CALENDAR_ID,
		places: 10,
		startingDate: new Date(Date.now() + 24 * 60 * 60 * 1000 * 2),
		status: CalendarStatus.ACTIVE,
		tripId: "trip-1",
		trip: {
			id: "trip-1",
			organizationId: ORG_ID,
			title: "Paris Trip",
			status: TripStatus.PUBLISHED,
		},
	},
};

beforeEach(() => {
	vi.clearAllMocks();
});

describe("BookingService.create", () => {
	it("throws NOT_FOUND when calendar slot is missing", async () => {
		prismaMock.tripCalendar.findUnique.mockResolvedValue(null);

		await expect(
			BookingService.create({
				calendarId: "cal-missing",
				fullName: "John",
				phone: "123",
				email: "john@example.com",
				participants: [],
				addons: [],
				source: BookingSource.SYSTEM,
			}),
		).rejects.toMatchObject({ code: "NOT_FOUND" });
	});

	it("throws BAD_REQUEST when calendar date is in the past", async () => {
		prismaMock.tripCalendar.findUnique.mockResolvedValue({
			...mockCalendar,
			startingDate: new Date(Date.now() - 1000), // past
		} as any);

		await expect(
			BookingService.create({
				calendarId: CALENDAR_ID,
				fullName: "John",
				phone: "123",
				email: "john@example.com",
				participants: [{ priceId: "p-adult", quantity: 2 }],
				addons: [],
				source: BookingSource.SYSTEM,
			}),
		).rejects.toMatchObject({ code: "BAD_REQUEST" });
	});

	it("successfully creates a pending booking inside a transaction", async () => {
		prismaMock.tripCalendar.findUnique.mockResolvedValue(mockCalendar as any);
		prismaMock.$transaction.mockImplementation(async (fn: any) =>
			fn(prismaMock),
		);

		prismaMock.booking.create.mockResolvedValue(mockBooking as any);

		const result = await BookingService.create({
			calendarId: CALENDAR_ID,
			fullName: "Alice Smith",
			phone: "+12345678",
			email: "alice@example.com",
			participants: [
				{ priceId: "p-adult", quantity: 2 },
				{ priceId: "p-child", quantity: 0 },
			],
			addons: [{ addonId: "a-lunch", quantity: 1 }],
			source: BookingSource.SYSTEM,
		});

		expect(prismaMock.booking.create).toHaveBeenCalledWith(
			expect.objectContaining({
				data: expect.objectContaining({
					calendarId: CALENDAR_ID,
					fullName: "Alice Smith",
					totalParticipants: 2,
					source: BookingSource.SYSTEM,
				}),
			}),
		);

		expect(prismaMock.bookingParticipant.createMany).toHaveBeenCalledOnce();
		expect(prismaMock.bookingAddon.createMany).toHaveBeenCalledOnce();
		expect(prismaMock.bookingStatusEvent.create).toHaveBeenCalledWith(
			expect.objectContaining({
				data: expect.objectContaining({
					actorType: "GUEST",
					reason: "Booking submitted by guest",
				}),
			}),
		);
		expect(result.id).toBe(BOOKING_ID);
	});

	it("stores AGENT source and logs an ORG_MEMBER event for agent-created bookings", async () => {
		prismaMock.tripCalendar.findUnique.mockResolvedValue(mockCalendar as any);
		prismaMock.$transaction.mockImplementation(async (fn: any) =>
			fn(prismaMock),
		);
		prismaMock.booking.create.mockResolvedValue(mockBooking as any);

		await BookingService.create({
			calendarId: CALENDAR_ID,
			fullName: "Bob Agent",
			phone: "+99887766",
			email: "bob@example.com",
			participants: [{ priceId: "p-adult", quantity: 1 }],
			addons: [],
			source: BookingSource.AGENT,
		});

		expect(prismaMock.booking.create).toHaveBeenCalledWith(
			expect.objectContaining({
				data: expect.objectContaining({
					source: BookingSource.AGENT,
				}),
			}),
		);

		expect(prismaMock.bookingStatusEvent.create).toHaveBeenCalledWith(
			expect.objectContaining({
				data: expect.objectContaining({
					actorType: "ORG_MEMBER",
					reason: "Booking created by agent",
				}),
			}),
		);
	});

	it("throws FORBIDDEN when the calendar belongs to another organization", async () => {
		prismaMock.tripCalendar.findUnique.mockResolvedValue({
			...mockCalendar,
			trip: {
				...mockCalendar.trip,
				organizationId: "org-other",
			},
		} as any);

		await expect(
			BookingService.create({
				calendarId: CALENDAR_ID,
				fullName: "Alice Smith",
				phone: "+12345678",
				email: "alice@example.com",
				participants: [{ priceId: "p-adult", quantity: 1 }],
				addons: [],
				source: BookingSource.AGENT,
				organizationId: ORG_ID,
			}),
		).rejects.toMatchObject({
			code: "FORBIDDEN",
			message: "You do not have access to this trip schedule",
		});
	});
});

describe("BookingService.listByOrganization", () => {
	it("scopes bookings to the organization and applies the trip filter", async () => {
		prismaMock.booking.findMany.mockResolvedValue([mockBooking as any]);

		await BookingService.listByOrganization(ORG_ID, { tripId: "trip-1" });

		expect(prismaMock.booking.findMany).toHaveBeenCalledWith(
			expect.objectContaining({
				where: {
					calendar: {
						trip: {
							organizationId: ORG_ID,
							id: "trip-1",
						},
					},
					status: undefined,
				},
			}),
		);
	});

	it("applies both status and trip filters when provided", async () => {
		prismaMock.booking.findMany.mockResolvedValue([mockBooking as any]);

		await BookingService.listByOrganization(ORG_ID, {
			tripId: "trip-1",
			status: BookingStatus.PENDING,
		});

		expect(prismaMock.booking.findMany).toHaveBeenCalledWith(
			expect.objectContaining({
				where: {
					calendar: {
						trip: {
							organizationId: ORG_ID,
							id: "trip-1",
						},
					},
					status: BookingStatus.PENDING,
				},
			}),
		);
	});

	it("returns all bookings for the organization when no filters are provided", async () => {
		prismaMock.booking.findMany.mockResolvedValue([mockBooking as any]);

		await BookingService.listByOrganization(ORG_ID);

		expect(prismaMock.booking.findMany).toHaveBeenCalledWith(
			expect.objectContaining({
				where: {
					calendar: {
						trip: {
							organizationId: ORG_ID,
							id: undefined,
						},
					},
					status: undefined,
				},
			}),
		);
	});
});

describe("BookingService.updateStatus", () => {
	it("throws NOT_FOUND if booking doesn't exist", async () => {
		prismaMock.$transaction.mockImplementation(async (fn: any) =>
			fn(prismaMock),
		);
		prismaMock.booking.findUnique.mockResolvedValue(null);

		await expect(
			BookingService.updateStatus({
				bookingId: "book-missing",
				toStatus: BookingStatus.CONFIRMED,
				actorId: "user-1",
			}),
		).rejects.toMatchObject({ code: "NOT_FOUND" });
	});

	it("handles concurrent overbooking by executing row lock and checking capacity", async () => {
		prismaMock.$transaction.mockImplementation(async (fn: any) =>
			fn(prismaMock),
		);
		prismaMock.booking.findUnique.mockResolvedValue(mockBooking as any);

		// Mock queryRaw to return locked calendar (places: 2)
		prismaMock.$queryRaw.mockResolvedValue([
			{ id: CALENDAR_ID, places: 2, status: "ACTIVE" },
		]);

		// Mock aggregate to return already confirmed count: 1
		prismaMock.booking.aggregate.mockResolvedValue({
			_sum: { totalParticipants: 1 },
		} as any);

		// Try to confirm mockBooking (which has 2 participants). Total would be 1 + 2 = 3 > 2 (exceeds capacity)
		await expect(
			BookingService.updateStatus({
				bookingId: BOOKING_ID,
				toStatus: BookingStatus.CONFIRMED,
				actorId: "user-1",
			}),
		).rejects.toMatchObject({
			code: "CONFLICT",
			message: expect.stringContaining("Overbooking blocked"),
		});
	});

	it("marks calendar status as FULL when capacity is met", async () => {
		prismaMock.$transaction.mockImplementation(async (fn: any) =>
			fn(prismaMock),
		);
		prismaMock.booking.findUnique.mockResolvedValue(mockBooking as any); // size = 2

		// Capacity is 2
		prismaMock.$queryRaw.mockResolvedValue([
			{ id: CALENDAR_ID, places: 2, status: "ACTIVE" },
		]);

		// Confirmed other is 0
		prismaMock.booking.aggregate.mockResolvedValue({
			_sum: { totalParticipants: 0 },
		} as any);

		prismaMock.booking.update.mockResolvedValue({
			...mockBooking,
			status: BookingStatus.CONFIRMED,
		} as any);

		await BookingService.updateStatus({
			bookingId: BOOKING_ID,
			toStatus: BookingStatus.CONFIRMED,
			actorId: "user-1",
		});

		expect(prismaMock.tripCalendar.update).toHaveBeenCalledWith({
			where: { id: CALENDAR_ID },
			data: { status: CalendarStatus.FULL },
		});
	});

	it("restores calendar status to ACTIVE when confirmed booking is cancelled", async () => {
		prismaMock.$transaction.mockImplementation(async (fn: any) =>
			fn(prismaMock),
		);

		// Starting as CONFIRMED
		prismaMock.booking.findUnique.mockResolvedValue({
			...mockBooking,
			status: BookingStatus.CONFIRMED,
		} as any);

		prismaMock.$queryRaw.mockResolvedValue([
			{ id: CALENDAR_ID, places: 10, status: "FULL" },
		]);

		prismaMock.booking.aggregate.mockResolvedValue({
			_sum: { totalParticipants: 4 }, // under 10
		} as any);

		prismaMock.tripCalendar.findUnique.mockResolvedValue({
			status: CalendarStatus.FULL,
		} as any);

		prismaMock.booking.update.mockResolvedValue({
			...mockBooking,
			status: BookingStatus.CANCELLED,
		} as any);

		// Mock cancellation policies as empty
		prismaMock.cancellationPolicy.findMany.mockResolvedValue([]);

		await BookingService.updateStatus({
			bookingId: BOOKING_ID,
			toStatus: BookingStatus.CANCELLED,
			actorId: "user-1",
		});

		expect(prismaMock.tripCalendar.update).toHaveBeenCalledWith({
			where: { id: CALENDAR_ID },
			data: { status: CalendarStatus.ACTIVE },
		});
	});

	it("throws BAD_REQUEST when trying to confirm/cancel a booking for a started activity", async () => {
		prismaMock.$transaction.mockImplementation(async (fn: any) =>
			fn(prismaMock),
		);
		prismaMock.booking.findUnique.mockResolvedValue({
			...mockBooking,
			calendar: {
				...mockBooking.calendar,
				startingDate: new Date(Date.now() - 10000), // past
			},
		} as any);

		await expect(
			BookingService.updateStatus({
				bookingId: BOOKING_ID,
				toStatus: BookingStatus.CONFIRMED,
				actorId: "user-1",
			}),
		).rejects.toMatchObject({
			code: "BAD_REQUEST",
			message:
				"Cannot confirm or cancel a booking for an activity that has already started",
		});

		await expect(
			BookingService.updateStatus({
				bookingId: BOOKING_ID,
				toStatus: BookingStatus.CANCELLED,
				actorId: "user-1",
			}),
		).rejects.toMatchObject({
			code: "BAD_REQUEST",
			message:
				"Cannot confirm or cancel a booking for an activity that has already started",
		});
	});

	it("throws BAD_REQUEST when trying to confirm/cancel a booking for a draft activity", async () => {
		prismaMock.$transaction.mockImplementation(async (fn: any) =>
			fn(prismaMock),
		);
		prismaMock.booking.findUnique.mockResolvedValue({
			...mockBooking,
			calendar: {
				...mockBooking.calendar,
				trip: {
					...mockBooking.calendar.trip,
					status: TripStatus.DRAFT,
				},
			},
		} as any);

		await expect(
			BookingService.updateStatus({
				bookingId: BOOKING_ID,
				toStatus: BookingStatus.CONFIRMED,
				actorId: "user-1",
			}),
		).rejects.toMatchObject({
			code: "BAD_REQUEST",
			message: "Cannot confirm or cancel a booking for a draft activity",
		});
	});

	it("throws BAD_REQUEST when trying to confirm/cancel a booking for a cancelled activity date", async () => {
		prismaMock.$transaction.mockImplementation(async (fn: any) =>
			fn(prismaMock),
		);
		prismaMock.booking.findUnique.mockResolvedValue({
			...mockBooking,
			calendar: {
				...mockBooking.calendar,
				status: CalendarStatus.CANCELLED,
			},
		} as any);

		await expect(
			BookingService.updateStatus({
				bookingId: BOOKING_ID,
				toStatus: BookingStatus.CONFIRMED,
				actorId: "user-1",
			}),
		).rejects.toMatchObject({
			code: "BAD_REQUEST",
			message:
				"Cannot confirm or cancel a booking for a cancelled activity date",
		});
	});
});
