import type { BookingStatus, CalendarStatus } from "@ithvir/db";

/**
 * Money value serialized for the client.
 * Prisma Decimal columns arrive as strings over the wire (no superjson transformer).
 */
export type MoneyString = string;

/**
 * Datetime serialized for the client.
 * Without a transformer, `Date` values are JSON-serialized to ISO-8601 strings.
 */
export type IsoDateTimeString = string;

export type TripBookingCounts = {
	total: number;
	pending: number;
	confirmed: number;
	cancelled: number;
	rejected: number;
};

export type TripParticipantCounts = {
	total: number;
	pending: number;
	confirmed: number;
};

export type TripRevenueTotals = {
	total: MoneyString;
	pending: MoneyString;
	confirmed: MoneyString;
	cancelled: MoneyString;
	rejected: MoneyString;
};

/**
 * Calendar-health counters: how many dates sit in each operational state
 * and how much capacity is left. Semantically named for dashboard "health" rows.
 */
export type TripCalendarHealth = {
	activeDates: number;
	fullDates: number;
	cancelledDates: number;
	remainingCapacity: number;
};

export type TripCalendarCounts = {
	total: number;
	active: number;
	full: number;
	cancelled: number;
	capacity: number;
	bookedSeats: number;
	remainingSeats: number;
	health: TripCalendarHealth;
};

/**
 * The single most operationally relevant departure for the provider:
 * the currently running departure if one is active, otherwise the next upcoming one.
 *
 * - `calendarId` is `null` when the trip has no upcoming/running dates.
 * - When `isRunning` is true, `startsInMs` is `null` and `endsInMs` is time to end.
 * - When `isRunning` is false, `endsInMs` is `null` and `startsInMs` is time to start.
 */
export type TripNextDeparture = {
	calendarId: string | null;
	startsAt: IsoDateTimeString | null;
	endsAt: IsoDateTimeString | null;
	startsInMs: number | null;
	endsInMs: number | null;
	isRunning: boolean;
	isFull: boolean;
};

/**
 * Anonymous trip-interest metrics from public page views.
 * `total` counts every recorded view; `uniqueVisitors` counts distinct identities
 * (session id if available, otherwise hashed IP). No personally identifiable
 * visitor data is ever surfaced.
 */
export type TripViewCounts = {
	total: number;
	uniqueVisitors: number;
};

/**
 * Trip-level operational stats, zero-filled so empty states require no client guesswork.
 * Booking statuses mirror `BookingStatus`; calendar statuses mirror `CalendarStatus`.
 */
export type TripDashboardStats = {
	tripId: string;
	bookings: TripBookingCounts;
	participants: TripParticipantCounts;
	revenue: TripRevenueTotals;
	calendars: TripCalendarCounts;
	nextDeparture: TripNextDeparture;
	views: TripViewCounts;
};

/**
 * A single operationally relevant calendar shown on the dashboard overview:
 * either the currently running departure or the next upcoming one.
 */
export type CalendarView = {
	calendarId: string;
	startsAt: IsoDateTimeString;
	endsAt: IsoDateTimeString;
	capacity: number;
	bookedSeats: number;
	remainingSeats: number;
	confirmedBookings: number;
	totalBookings: number;
	pendingBookings: number;
	canceledBookings: number;
	confirmedRevenue: number;
	isFull: boolean;
};

/**
 * The active and/or next calendar for a single trip, used by `trip.getCalendarOverview`.
 */
export type TripCalendarOverview = {
	tripId: string;
	tripTitle: string;
	activeCalendar?: CalendarView;
	nextCalendar?: CalendarView;
};

export type BookingStatStatus = BookingStatus;
export type CalendarStatStatus = CalendarStatus;
