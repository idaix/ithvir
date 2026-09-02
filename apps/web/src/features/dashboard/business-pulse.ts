import { format, startOfMonth, subMonths } from "date-fns";
import type { TripStats } from "@/features/trips/type";
import type { RecentBooking } from "./components/recent-bookings";

/**
 * A single business-wide up next departure. Comes either from a running trip
 * (isRunning) or the closest upcoming one. Mirrors the per-trip shape but
 * carries the owning trip so the pulse can link somewhere.
 */
export type UpcomingDeparture = {
	tripId: string;
	tripTitle: string;
	startsInMs: number | null;
	endsInMs: number | null;
	isRunning: boolean;
	isFull: boolean;
	startsAt: string | null;
	endsAt: string | null;
};

/**
 * Business-wide pulse computed client-side from the per-trip stats endpoint.
 * Deliberately pure: keeps the home dashboard free of a second aggregation
 * service until the dashboard needs data the trip stats endpoint can not provide.
 */
export type BusinessPulse = {
	totalConfirmedRevenue: number;
	totalPendingBookings: number;
	totalSeatsBooked: number;
	totalCapacity: number;
	totalViews: number;
	totalUniqueVisitors: number;
	tripsWithDates: number;
	upcomingDepartures: UpcomingDeparture[];
};

export function toMoneyNumber(value: string): number {
	const parsed = Number.parseFloat(value);
	return Number.isNaN(parsed) ? 0 : parsed;
}

export const EMPTY_PULSE: BusinessPulse = {
	totalConfirmedRevenue: 0,
	totalPendingBookings: 0,
	totalSeatsBooked: 0,
	totalCapacity: 0,
	totalViews: 0,
	totalUniqueVisitors: 0,
	tripsWithDates: 0,
	upcomingDepartures: [],
};

/**
 * Cross-trip revenue split by booking status, computed from the per-trip stats.
 * `confirmed` is money already booked; `pending` is demand awaiting a response;
 * `cancelled` and `rejected` are demand that fell through.
 */
export type RevenueBreakdown = {
	confirmed: number;
	pending: number;
	cancelled: number;
	rejected: number;
};

export const EMPTY_REVENUE_BREAKDOWN: RevenueBreakdown = {
	confirmed: 0,
	pending: 0,
	cancelled: 0,
	rejected: 0,
};

export function computeRevenueBreakdown(
	stats: TripStats[] = [],
): RevenueBreakdown {
	const breakdown: RevenueBreakdown = {
		confirmed: 0,
		pending: 0,
		cancelled: 0,
		rejected: 0,
	};

	for (const stat of stats) {
		breakdown.confirmed += toMoneyNumber(stat.revenue.confirmed);
		breakdown.pending += toMoneyNumber(stat.revenue.pending);
		breakdown.cancelled += toMoneyNumber(stat.revenue.cancelled);
		breakdown.rejected += toMoneyNumber(stat.revenue.rejected);
	}

	return breakdown;
}

function toUpcomingDeparture(
	stats: TripStats,
	title: string,
): UpcomingDeparture | null {
	const next = stats.nextDeparture;
	if (!next || next.calendarId === null) return null;

	return {
		tripId: stats.tripId,
		tripTitle: title,
		startsInMs: next.startsInMs,
		endsInMs: next.endsInMs,
		isRunning: next.isRunning,
		isFull: next.isFull,
		startsAt: next.startsAt,
		endsAt: next.endsAt,
	};
}

function departureSortKey(a: UpcomingDeparture): {
	runningFirst: number;
	time: number;
} {
	// Running departures are the most urgent and always lead the list,
	// then upcoming ones ordered by time to start.
	if (a.isRunning) {
		return { runningFirst: 0, time: a.endsInMs ?? Number.POSITIVE_INFINITY };
	}
	return { runningFirst: 1, time: a.startsInMs ?? Number.POSITIVE_INFINITY };
}

/**
 * Aggregates the per-trip dashboard stats into a top-level business pulse.
 *
 * @param stats Per-trip stats from `trip.getDashboardStats`.
 * @param titlesById Map of tripId -> display title (from basic trip listing).
 */
export function computeBusinessPulse(
	stats: TripStats[] = [],
	titlesById: ReadonlyMap<string, string> = new Map(),
): BusinessPulse {
	const pulse: BusinessPulse = {
		totalConfirmedRevenue: 0,
		totalPendingBookings: 0,
		totalSeatsBooked: 0,
		totalCapacity: 0,
		totalViews: 0,
		totalUniqueVisitors: 0,
		tripsWithDates: 0,
		upcomingDepartures: [],
	};

	for (const stat of stats) {
		const title = titlesById.get(stat.tripId) ?? "Untitled trip";

		pulse.totalConfirmedRevenue += toMoneyNumber(stat.revenue.confirmed);
		pulse.totalPendingBookings += stat.bookings.pending;
		pulse.totalSeatsBooked += stat.calendars.bookedSeats;
		pulse.totalCapacity += stat.calendars.capacity;

		pulse.totalViews += stat.views.total;
		pulse.totalUniqueVisitors += stat.views.uniqueVisitors;

		if (stat.calendars.total > 0) {
			pulse.tripsWithDates += 1;
		}

		const departure = toUpcomingDeparture(stat, title);
		if (departure) pulse.upcomingDepartures.push(departure);
	}

	pulse.upcomingDepartures.sort((a, b) => {
		const ka = departureSortKey(a);
		const kb = departureSortKey(b);
		return ka.runningFirst - kb.runningFirst || ka.time - kb.time;
	});

	return pulse;
}

/**
 * A single row of the per-trip "Trip performance" table, drawn from one
 * `TripStats` entry. Keeps the per-trip granularity the aggregated pulse drops.
 */
export type TripPerformanceRow = {
	tripId: string;
	tripTitle: string;
	confirmedRevenue: number;
	pendingBookings: number;
	confirmedBookings: number;
	bookedSeats: number;
	capacity: number;
	nextDeparture: UpcomingDeparture | null;
};

/**
 * Maps each per-trip stat to a display row for the trip performance table,
 * most profitable first. Untitled trips fall back to "Untitled trip".
 */
export function getTripPerformanceRows(
	stats: TripStats[] = [],
	titlesById: ReadonlyMap<string, string> = new Map(),
): TripPerformanceRow[] {
	return stats
		.map((stat) => {
			const tripTitle = titlesById.get(stat.tripId) ?? "Untitled trip";
			return {
				tripId: stat.tripId,
				tripTitle,
				confirmedRevenue: toMoneyNumber(stat.revenue.confirmed),
				pendingBookings: stat.bookings.pending,
				confirmedBookings: stat.bookings.confirmed,
				bookedSeats: stat.calendars.bookedSeats,
				capacity: stat.calendars.capacity,
				nextDeparture: toUpcomingDeparture(stat, tripTitle),
			};
		})
		.sort((a, b) => {
			const revenueDiff = b.confirmedRevenue - a.confirmedRevenue;
			if (revenueDiff !== 0) return revenueDiff;
			return a.tripTitle.localeCompare(b.tripTitle);
		});
}

/**
 * A single month bucket on the confirmed revenue chart.
 * `month` is the YYYY-MM key; `label` is a human friendly month label.
 */
export type MonthlyRevenue = {
	month: string;
	label: string;
	revenue: number;
};

export type MonthlyBookings = {
	month: string;
	label: string;
	count: number;
};

export type MonthlyViews = {
	month: string;
	label: string;
	count: number;
};

/**
 * Groups CONFIRMED bookings by the month of their `createdAt` and returns a
 * zero-filled series of the last `months` months (oldest first). Missing months
 * in the window are filled with zero so the chart renders contiguous bars.
 */
export function getMonthlyRevenue(
	bookings: RecentBooking[] = [],
	months = 6,
): MonthlyRevenue[] {
	const today = startOfMonth(new Date());
	const buckets = new Map<string, { label: string; revenue: number }>();

	for (let i = months - 1; i >= 0; i -= 1) {
		const monthStart = subMonths(today, i);
		const key = format(monthStart, "yyyy-MM");
		buckets.set(key, { label: format(monthStart, "MMM yy"), revenue: 0 });
	}

	for (const booking of bookings) {
		if (booking.status !== "CONFIRMED") continue;
		const monthStart = startOfMonth(new Date(booking.createdAt));
		const key = format(monthStart, "yyyy-MM");
		const bucket = buckets.get(key);
		if (!bucket) continue;
		bucket.revenue += toMoneyNumber(booking.totalAmount);
	}

	return [...buckets.entries()].map(([month, { label, revenue }]) => ({
		month,
		label,
		revenue,
	}));
}

/**
 * Zero-filled monthly booking counts (all statuses) for the last `months` months.
 */
export function getMonthlyBookings(
	bookings: RecentBooking[] = [],
	months = 6,
): MonthlyBookings[] {
	const today = startOfMonth(new Date());
	const buckets = new Map<string, { label: string; count: number }>();

	for (let i = months - 1; i >= 0; i -= 1) {
		const monthStart = subMonths(today, i);
		const key = format(monthStart, "yyyy-MM");
		buckets.set(key, { label: format(monthStart, "MMM yy"), count: 0 });
	}

	for (const booking of bookings) {
		const monthStart = startOfMonth(new Date(booking.createdAt));
		const key = format(monthStart, "yyyy-MM");
		const bucket = buckets.get(key);
		if (!bucket) continue;
		bucket.count += 1;
	}

	return [...buckets.entries()].map(([month, { label, count }]) => ({
		month,
		label,
		count,
	}));
}
