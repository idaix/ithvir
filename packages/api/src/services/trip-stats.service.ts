import prisma, { BookingStatus, CalendarStatus, Prisma } from "@ithvir/db";
import type {
	CalendarView,
	TripCalendarOverview,
	TripDashboardStats,
	TripNextDeparture,
} from "../types/trip-stats";

type CalendarRow = {
	id: string;
	tripId: string;
	startingDate: Date;
	endingDate: Date;
	places: number;
	status: CalendarStatus;
};

type StatusAccumulator = {
	count: number;
	participants: number;
	revenue: Prisma.Decimal;
};

type TripAccumulator = {
	tripId: string;
	bookings: {
		total: number;
		pending: StatusAccumulator;
		confirmed: StatusAccumulator;
		cancelled: StatusAccumulator;
		rejected: StatusAccumulator;
	};
	calendars: {
		total: number;
		active: number;
		full: number;
		cancelled: number;
		capacity: number;
		bookedSeats: number;
	};
	liveCalendars: CalendarRow[];
	views: ViewAccumulator;
};

type ViewAccumulator = {
	total: number;
	sessionVisitors: number;
	ipOnlyVisitors: number;
};

type BookingBucket = keyof Omit<TripAccumulator["bookings"], "total">;

const STATUS_BUCKET: Record<BookingStatus, BookingBucket> = {
	[BookingStatus.PENDING]: "pending",
	[BookingStatus.CONFIRMED]: "confirmed",
	[BookingStatus.CANCELLED]: "cancelled",
	[BookingStatus.REJECTED]: "rejected",
};

function emptyStatusAccumulator(): StatusAccumulator {
	return { count: 0, participants: 0, revenue: new Prisma.Decimal(0) };
}

function createAccumulator(tripId: string): TripAccumulator {
	return {
		tripId,
		bookings: {
			total: 0,
			pending: emptyStatusAccumulator(),
			confirmed: emptyStatusAccumulator(),
			cancelled: emptyStatusAccumulator(),
			rejected: emptyStatusAccumulator(),
		},
		calendars: {
			total: 0,
			active: 0,
			full: 0,
			cancelled: 0,
			capacity: 0,
			bookedSeats: 0,
		},
		liveCalendars: [],
		views: {
			total: 0,
			sessionVisitors: 0,
			ipOnlyVisitors: 0,
		},
	};
}

function toMoney(value: Prisma.Decimal): string {
	return value.toString();
}

/**
 * The currently running departure wins; otherwise the next upcoming non-cancelled one.
 * Dates are serialized to ISO strings to match the wire format (no superjson transformer).
 */
function computeDeparture(
	liveCalendars: CalendarRow[],
	now: Date,
): TripNextDeparture {
	const nowMs = now.getTime();
	const sorted = liveCalendars
		.slice()
		.sort((a, b) => a.startingDate.getTime() - b.startingDate.getTime());

	const running = sorted.find(
		(c) => c.startingDate.getTime() <= nowMs && c.endingDate.getTime() >= nowMs,
	);

	if (running) {
		return {
			calendarId: running.id,
			startsAt: running.startingDate.toISOString(),
			endsAt: running.endingDate.toISOString(),
			startsInMs: null,
			endsInMs: Math.max(0, running.endingDate.getTime() - nowMs),
			isRunning: true,
			isFull: running.status === CalendarStatus.FULL,
		};
	}

	const next = sorted.find((c) => c.startingDate.getTime() > nowMs);
	if (next) {
		return {
			calendarId: next.id,
			startsAt: next.startingDate.toISOString(),
			endsAt: next.endingDate.toISOString(),
			startsInMs: Math.max(0, next.startingDate.getTime() - nowMs),
			endsInMs: null,
			isRunning: false,
			isFull: next.status === CalendarStatus.FULL,
		};
	}

	return {
		calendarId: null,
		startsAt: null,
		endsAt: null,
		startsInMs: null,
		endsInMs: null,
		isRunning: false,
		isFull: false,
	};
}

function toDashboardStats(acc: TripAccumulator, now: Date): TripDashboardStats {
	const { bookings, calendars } = acc;

	const totalRevenue = bookings.pending.revenue
		.add(bookings.confirmed.revenue)
		.add(bookings.cancelled.revenue)
		.add(bookings.rejected.revenue);

	const remainingCapacity = Math.max(
		0,
		calendars.capacity - calendars.bookedSeats,
	);

	return {
		tripId: acc.tripId,
		bookings: {
			total: bookings.total,
			pending: bookings.pending.count,
			confirmed: bookings.confirmed.count,
			cancelled: bookings.cancelled.count,
			rejected: bookings.rejected.count,
		},
		participants: {
			total:
				bookings.pending.participants +
				bookings.confirmed.participants +
				bookings.cancelled.participants +
				bookings.rejected.participants,
			pending: bookings.pending.participants,
			confirmed: bookings.confirmed.participants,
		},
		revenue: {
			total: toMoney(totalRevenue),
			pending: toMoney(bookings.pending.revenue),
			confirmed: toMoney(bookings.confirmed.revenue),
			cancelled: toMoney(bookings.cancelled.revenue),
			rejected: toMoney(bookings.rejected.revenue),
		},
		calendars: {
			total: calendars.total,
			active: calendars.active,
			full: calendars.full,
			cancelled: calendars.cancelled,
			capacity: calendars.capacity,
			bookedSeats: calendars.bookedSeats,
			remainingSeats: remainingCapacity,
			health: {
				activeDates: calendars.active,
				fullDates: calendars.full,
				cancelledDates: calendars.cancelled,
				remainingCapacity,
			},
		},
		nextDeparture: computeDeparture(acc.liveCalendars, now),
		views: {
			total: acc.views.total,
			uniqueVisitors: acc.views.sessionVisitors + acc.views.ipOnlyVisitors,
		},
	};
}

export const TripStatsService = {
	/**
	 * Per-trip dashboard stats for every non-archived trip owned by the org.
	 * Zero-filled so published trips with no bookings render clean empty states.
	 */
	async getByOrganization(
		organizationId: string,
		includeArchived = false,
	): Promise<TripDashboardStats[]> {
		const trips = await prisma.trip.findMany({
			where: {
				organizationId,
				status: includeArchived ? undefined : { not: "ARCHIVED" },
			},
			select: { id: true },
		});

		if (trips.length === 0) return [];

		const tripIds = trips.map((trip) => trip.id);
		const now = new Date();

		const [calendars, bookings, viewTotals, viewIdentities] = await Promise.all(
			[
				prisma.tripCalendar.findMany({
					where: { tripId: { in: tripIds } },
					select: {
						id: true,
						tripId: true,
						startingDate: true,
						endingDate: true,
						places: true,
						status: true,
					},
				}),
				prisma.booking.findMany({
					where: { calendar: { trip: { organizationId } } },
					select: {
						calendarId: true,
						status: true,
						totalParticipants: true,
						totalAmount: true,
					},
				}),
				prisma.tripView.groupBy({
					by: ["tripId"],
					where: { tripId: { in: tripIds } },
					_count: { _all: true },
				}),
				prisma.tripView.groupBy({
					by: ["tripId", "sessionId", "ipHash"],
					where: { tripId: { in: tripIds } },
				}),
			],
		);

		const calendarById = new Map<string, CalendarRow>(
			calendars.map((calendar) => [calendar.id, calendar]),
		);
		const statsById = new Map<string, TripAccumulator>();
		for (const trip of trips) {
			statsById.set(trip.id, createAccumulator(trip.id));
		}

		for (const row of viewTotals) {
			const acc = statsById.get(row.tripId);
			if (!acc) continue;
			acc.views.total += row._count._all;
		}

		for (const row of viewIdentities) {
			const acc = statsById.get(row.tripId);
			if (!acc) continue;
			// Each groupBy row is one distinct (tripId, sessionId, ipHash) combo.
			// Prefer session id as the identity; hashed IP only counts when no
			// session id exists so a single visitor is never double-counted.
			if (row.sessionId) {
				acc.views.sessionVisitors += 1;
			} else if (row.ipHash) {
				acc.views.ipOnlyVisitors += 1;
			}
		}

		for (const calendar of calendars) {
			const acc = statsById.get(calendar.tripId);
			if (!acc) continue;

			acc.calendars.total += 1;
			if (calendar.status === CalendarStatus.ACTIVE) {
				acc.calendars.active += 1;
			} else if (calendar.status === CalendarStatus.FULL) {
				acc.calendars.full += 1;
			} else if (calendar.status === CalendarStatus.CANCELLED) {
				acc.calendars.cancelled += 1;
			}

			// Cancelled dates contribute no capacity, but FULL dates still hold seats.
			if (calendar.status !== CalendarStatus.CANCELLED) {
				acc.calendars.capacity += calendar.places;
				acc.liveCalendars.push(calendar);
			}
		}

		for (const booking of bookings) {
			const calendar = calendarById.get(booking.calendarId);
			if (!calendar) continue;

			const acc = statsById.get(calendar.tripId);
			if (!acc) continue;

			const bucket = acc.bookings[STATUS_BUCKET[booking.status]];
			acc.bookings.total += 1;
			bucket.count += 1;
			bucket.participants += booking.totalParticipants;
			bucket.revenue = bucket.revenue.add(
				new Prisma.Decimal(booking.totalAmount),
			);

			if (
				calendar.status !== CalendarStatus.CANCELLED &&
				booking.status === BookingStatus.CONFIRMED
			) {
				acc.calendars.bookedSeats += booking.totalParticipants;
			}
		}

		return trips
			.map((trip) => statsById.get(trip.id))
			.filter((acc): acc is TripAccumulator => Boolean(acc))
			.map((acc) => toDashboardStats(acc, now));
	},

	/**
	 * Returns, for every non-archived trip, the currently running calendar and/or
	 * the next upcoming one. Used by the dashboard overview's "Active & next trips".
	 * Trips with neither are omitted.
	 */
	async getCalendarOverview(
		organizationId: string,
	): Promise<TripCalendarOverview[]> {
		const calendars = await prisma.tripCalendar.findMany({
			where: {
				trip: { organizationId, status: { not: "ARCHIVED" } },
				status: { not: CalendarStatus.CANCELLED },
			},
			include: {
				trip: { select: { id: true, title: true } },
				bookings: {
					select: { status: true, totalParticipants: true, totalAmount: true },
				},
			},
		});

		const rows = new Map<string, TripCalendarOverview>();
		const now = Date.now();

		for (const calendar of calendars) {
			const calendarId = calendar.id;
			const tripId = calendar.trip.id;

			let bookedSeats = 0;
			let confirmedBookings = 0;
			let pendingBookings = 0;
			let canceledBookings = 0;
			let confirmedRevenue = 0;

			for (const booking of calendar.bookings) {
				switch (booking.status) {
					case BookingStatus.CONFIRMED:
						bookedSeats += booking.totalParticipants;
						confirmedBookings += 1;
						confirmedRevenue += booking.totalAmount.toNumber();
						break;
					case BookingStatus.PENDING:
						pendingBookings += 1;
						break;
					case BookingStatus.CANCELLED:
						canceledBookings += 1;
						break;
					default:
						break;
				}
			}

			const view: CalendarView = {
				calendarId,
				startsAt: calendar.startingDate.toISOString(),
				endsAt: calendar.endingDate.toISOString(),
				capacity: calendar.places,
				bookedSeats,
				remainingSeats: Math.max(0, calendar.places - bookedSeats),
				confirmedBookings,
				totalBookings: calendar.bookings.length,
				pendingBookings,
				canceledBookings,
				confirmedRevenue,
				isFull: bookedSeats >= calendar.places,
			};

			const tripIdStr = String(tripId);
			const row = rows.get(tripIdStr);
			const startingMs = calendar.startingDate.getTime();
			const isActive =
				startingMs <= now && calendar.endingDate.getTime() >= now;

			if (!row) {
				const overview: TripCalendarOverview = {
					tripId: tripIdStr,
					tripTitle: calendar.trip.title,
				};
				if (isActive) {
					overview.activeCalendar = view;
				} else if (startingMs > now) {
					overview.nextCalendar = view;
				}
				if (overview.activeCalendar || overview.nextCalendar) {
					rows.set(tripIdStr, overview);
				}
				continue;
			}

			if (isActive) {
				row.activeCalendar = view;
			} else if (startingMs > now && !row.nextCalendar) {
				row.nextCalendar = view;
			}
		}

		return [...rows.values()];
	},

	/**
	 * Monthly page-view totals for every trip owned by the org.
	 * Zero-filled for the last `months` months (oldest first).
	 */
	async getMonthlyViewCounts(
		organizationId: string,
		months = 6,
	): Promise<{ month: string; label: string; count: number }[]> {
		const MONTH_NAMES = [
			"Jan",
			"Feb",
			"Mar",
			"Apr",
			"May",
			"Jun",
			"Jul",
			"Aug",
			"Sep",
			"Oct",
			"Nov",
			"Dec",
		];

		const toMonthKey = (d: Date) =>
			`${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;

		const toMonthLabel = (d: Date) =>
			`${MONTH_NAMES[d.getUTCMonth()]} ${String(d.getUTCFullYear()).slice(2)}`;

		const startOfMonth = (d: Date) => {
			const r = new Date(d);
			r.setUTCDate(1);
			r.setUTCHours(0, 0, 0, 0);
			return r;
		};

		const subMonths = (d: Date, n: number) => {
			const r = new Date(d);
			r.setUTCMonth(r.getUTCMonth() - n);
			return r;
		};

		const now = new Date();
		const currentMonthStart = startOfMonth(now);
		const buckets = new Map<string, { label: string; count: number }>();

		for (let i = months - 1; i >= 0; i--) {
			const monthStart = startOfMonth(subMonths(currentMonthStart, i));
			const key = toMonthKey(monthStart);
			buckets.set(key, { label: toMonthLabel(monthStart), count: 0 });
		}

		const oldestMonth = startOfMonth(subMonths(currentMonthStart, months - 1));

		const rows: { month: string; count: bigint }[] = await prisma.$queryRaw`
				SELECT
					to_char(date_trunc('month', tv."createdAt"), 'YYYY-MM') AS month,
					COUNT(*)::bigint AS count
				FROM "trip_view" tv
				JOIN "trip" t ON t.id = tv."tripId"
				WHERE t."organizationId" = ${organizationId}
					AND tv."createdAt" >= ${oldestMonth}
				GROUP BY date_trunc('month', tv."createdAt")
				ORDER BY date_trunc('month', tv."createdAt")
			`;

		for (const row of rows) {
			const bucket = buckets.get(row.month);
			if (bucket) {
				bucket.count = Number(row.count);
			}
		}

		return [...buckets.entries()].map(([month, { label, count }]) => ({
			month,
			label,
			count,
		}));
	},
};
