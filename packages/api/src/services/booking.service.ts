import prisma, {
	ActorType,
	BookingSource,
	BookingStatus,
	CalendarStatus,
	Prisma,
	TripStatus,
} from "@ithvir/db";
import { TRPCError } from "@trpc/server";

export type CreateBookingInput = {
	calendarId: string;
	fullName: string;
	phone: string;
	email: string;
	participants: {
		priceId: string;
		quantity: number;
	}[];
	addons: {
		addonId: string;
		quantity: number;
	}[];
	source: BookingSource;
	organizationId?: string;
};

export type UpdateBookingStatusInput = {
	bookingId: string;
	toStatus: BookingStatus;
	actorId: string;
	reason?: string;
};

const PAGE_SIZE = 10;

export type BookingListFilters = {
	status?: BookingStatus;
	tripId?: string;
	source?: BookingSource;
	createdAtFrom?: Date;
	createdAtTo?: Date;
};

function buildWhere(organizationId: string, filters?: BookingListFilters) {
	const where: Prisma.BookingWhereInput = {
		calendar: {
			trip: {
				organizationId,
				...(filters?.tripId ? { id: filters.tripId } : {}),
			},
		},
		...(filters?.status ? { status: filters.status } : {}),
		...(filters?.source ? { source: filters.source } : {}),
	};

	if (filters?.createdAtFrom || filters?.createdAtTo) {
		where.createdAt = {};
		if (filters.createdAtFrom) where.createdAt.gte = filters.createdAtFrom;
		if (filters.createdAtTo) where.createdAt.lte = filters.createdAtTo;
	}

	return where;
}

export const BookingService = {
	async getById(bookingId: string, organizationId: string) {
		const booking = await prisma.booking.findUnique({
			where: { id: bookingId },
			include: {
				calendar: {
					include: {
						trip: {
							select: {
								id: true,
								organizationId: true,
								title: true,
							},
						},
					},
				},
				participants: true,
				addons: true,
				events: {
					orderBy: { createdAt: "desc" },
				},
			},
		});

		if (!booking) {
			throw new TRPCError({ code: "NOT_FOUND", message: "Booking not found" });
		}

		if (booking.calendar.trip.organizationId !== organizationId) {
			throw new TRPCError({
				code: "FORBIDDEN",
				message: "You do not have access to this booking",
			});
		}

		return booking;
	},

	async listByOrganization(
		organizationId: string,
		filters?: BookingListFilters,
	) {
		return await prisma.booking.findMany({
			where: buildWhere(organizationId, filters),
			include: {
				calendar: {
					include: {
						trip: {
							select: {
								organization: {
									select: {
										slug: true,
									},
								},
								title: true,
								id: true,
								slug: true,
								status: true,
								medias: {
									select: {
										url: true,
									},
								},
							},
						},
					},
				},
			},
			orderBy: { createdAt: "desc" },
		});
	},

	async listByOrganizationPage(
		organizationId: string,
		filters?: BookingListFilters & {
			cursor?: string | null;
		},
	) {
		const where = buildWhere(organizationId, filters);
		const limit = PAGE_SIZE + 1;

		const [rows, total] = await prisma.$transaction([
			prisma.booking.findMany({
				where,
				take: limit,
				skip: filters?.cursor ? 1 : undefined,
				cursor: filters?.cursor ? { id: filters.cursor } : undefined,
				include: {
					calendar: {
						include: {
							trip: {
								select: {
									organization: {
										select: {
											slug: true,
										},
									},
									title: true,
									id: true,
									slug: true,
									status: true,
									medias: {
										select: {
											url: true,
										},
									},
								},
							},
						},
					},
				},
				orderBy: [{ createdAt: "desc" }, { id: "desc" }],
			}),
			prisma.booking.count({ where }),
		]);

		const hasMore = rows.length > PAGE_SIZE;
		const items = hasMore ? rows.slice(0, PAGE_SIZE) : rows;
		const lastItem = items[items.length - 1];

		return {
			items,
			nextCursor: hasMore && lastItem ? lastItem.id : null,
			total,
		};
	},

	async create(input: CreateBookingInput) {
		const { calendarId, fullName, phone, email, participants, addons, source } =
			input;

		// 1. Fetch calendar details and associated trip prices/addons
		const calendar = await prisma.tripCalendar.findUnique({
			where: { id: calendarId },
			include: {
				trip: {
					include: {
						prices: true,
						addons: true,
					},
				},
			},
		});

		if (!calendar) {
			throw new TRPCError({
				code: "NOT_FOUND",
				message: "Trip schedule not found",
			});
		}

		// Ensure the booking cannot reference data belonging to another organization
		if (
			input.organizationId &&
			calendar.trip.organizationId !== input.organizationId
		) {
			throw new TRPCError({
				code: "FORBIDDEN",
				message: "You do not have access to this trip schedule",
			});
		}

		if (
			calendar.trip.status === TripStatus.DRAFT ||
			calendar.trip.status === TripStatus.ARCHIVED
		) {
			throw new TRPCError({
				code: "NOT_FOUND",
				message: "Trip not found",
			});
		}

		if (calendar.status === CalendarStatus.FULL) {
			throw new TRPCError({
				code: "PRECONDITION_FAILED",
				message: "Schedule is full",
			});
		}

		if (calendar.status === CalendarStatus.CANCELLED) {
			throw new TRPCError({
				code: "PRECONDITION_FAILED",
				message: "Schedule cancelled",
			});
		}

		if (calendar.startingDate < new Date()) {
			throw new TRPCError({
				code: "BAD_REQUEST",
				message: "Cannot book a trip that has already started or departed",
			});
		}

		// 2. Validate participants and addons, calculating totals
		let totalParticipants = 0;
		let totalAmount = new Prisma.Decimal(0);

		const participantDataToCreate: Omit<
			Prisma.BookingParticipantCreateManyBookingInput,
			"bookingId"
		>[] = [];

		const addonDataToCreate: Omit<
			Prisma.BookingAddonCreateManyBookingInput,
			"bookingId"
		>[] = [];

		// Match participant selections
		for (const p of participants) {
			if (p.quantity <= 0) continue;
			const tripPrice = calendar.trip.prices.find((tp) => tp.id === p.priceId);
			if (!tripPrice) {
				throw new TRPCError({
					code: "BAD_REQUEST",
					message: `Pricing option ${p.priceId} is invalid for this trip`,
				});
			}

			const unitPrice = new Prisma.Decimal(tripPrice.price);
			const subtotal = unitPrice.mul(p.quantity);

			totalParticipants += p.quantity;
			totalAmount = totalAmount.add(subtotal);

			participantDataToCreate.push({
				priceId: tripPrice.id,
				label: tripPrice.name,
				unitPrice,
				quantity: p.quantity,
				subtotal,
			});
		}

		if (totalParticipants <= 0) {
			throw new TRPCError({
				code: "BAD_REQUEST",
				message: "You must select at least one participant",
			});
		}

		// Match addon selections
		for (const a of addons) {
			if (a.quantity <= 0) continue;
			const tripAddon = calendar.trip.addons.find((ta) => ta.id === a.addonId);
			if (!tripAddon) {
				throw new TRPCError({
					code: "BAD_REQUEST",
					message: `Addon option ${a.addonId} is invalid for this trip`,
				});
			}

			const unitPrice = new Prisma.Decimal(tripAddon.price);
			const subtotal = unitPrice.mul(a.quantity);

			totalAmount = totalAmount.add(subtotal);

			addonDataToCreate.push({
				addonId: tripAddon.id,
				label: tripAddon.label,
				unitPrice,
				quantity: a.quantity,
				subtotal,
			});
		}

		// 3. Create the booking under PENDING status inside a transaction
		return await prisma.$transaction(async (tx) => {
			const booking = await tx.booking.create({
				data: {
					calendarId,
					fullName: fullName.trim(),
					phone: phone.trim(),
					email: email.trim().toLowerCase(),
					status: BookingStatus.PENDING,
					source,
					totalParticipants,
					totalAmount,
				},
			});

			if (participantDataToCreate.length > 0) {
				await tx.bookingParticipant.createMany({
					data: participantDataToCreate.map((p) => ({
						...p,
						bookingId: booking.id,
					})),
				});
			}

			if (addonDataToCreate.length > 0) {
				await tx.bookingAddon.createMany({
					data: addonDataToCreate.map((a) => ({
						...a,
						bookingId: booking.id,
					})),
				});
			}

			// Log initial submission status event
			await tx.bookingStatusEvent.create({
				data: {
					bookingId: booking.id,
					fromStatus: null,
					toStatus: BookingStatus.PENDING,
					actorType:
						source === BookingSource.AGENT
							? ActorType.ORG_MEMBER
							: ActorType.GUEST,
					reason:
						source === BookingSource.AGENT
							? "Booking created by agent"
							: "Booking submitted by guest",
				},
			});

			return booking;
		});
	},

	async updateStatus(input: UpdateBookingStatusInput) {
		const { bookingId, toStatus, actorId, reason } = input;

		return await prisma.$transaction(async (tx) => {
			// 1. Fetch current booking details
			const booking = await tx.booking.findUnique({
				where: { id: bookingId },
				include: {
					calendar: {
						include: {
							trip: {
								select: {
									id: true,
									status: true,
									organizationId: true,
								},
							},
						},
					},
				},
			});

			if (!booking) {
				throw new TRPCError({
					code: "NOT_FOUND",
					message: "Booking not found",
				});
			}

			const fromStatus = booking.status;

			// Idempotent guard
			if (fromStatus === toStatus) {
				return booking;
			}

			// Check if activity is started / draft / cancelled for confirm/cancel actions
			if (
				toStatus === BookingStatus.CONFIRMED ||
				toStatus === BookingStatus.CANCELLED
			) {
				const isStarted = booking.calendar.startingDate < new Date();
				const isDraft = booking.calendar.trip.status === TripStatus.DRAFT;
				const isCancelled =
					booking.calendar.status === CalendarStatus.CANCELLED;

				if (isStarted) {
					throw new TRPCError({
						code: "BAD_REQUEST",
						message:
							"Cannot confirm or cancel a booking for an activity that has already started",
					});
				}
				if (isDraft) {
					throw new TRPCError({
						code: "BAD_REQUEST",
						message: "Cannot confirm or cancel a booking for a draft activity",
					});
				}
				if (isCancelled) {
					throw new TRPCError({
						code: "BAD_REQUEST",
						message:
							"Cannot confirm or cancel a booking for a cancelled activity date",
					});
				}
			}

			const calendarId = booking.calendarId;

			// 2. Perform Row locking on the calendar row
			const [calendarLock] = await tx.$queryRaw<
				[{ id: string; places: number; status: string }]
			>`
        SELECT "id", "places", "status" FROM "trip_calendar"
        WHERE "id" = ${calendarId}
        FOR UPDATE
      `;

			if (!calendarLock) {
				throw new TRPCError({
					code: "NOT_FOUND",
					message: "Associated calendar date not found",
				});
			}

			// 3. Concurrency / Capacity checks
			const isCurrentlyConfirmed = fromStatus === BookingStatus.CONFIRMED;
			const isTransitioningToConfirmed = toStatus === BookingStatus.CONFIRMED;

			// Aggregate confirmed participants (excluding this booking to avoid double counting if it's already confirmed)
			const confirmedAgg = await tx.booking.aggregate({
				where: {
					calendarId,
					status: BookingStatus.CONFIRMED,
					id: { not: bookingId },
				},
				_sum: { totalParticipants: true },
			});
			const currentConfirmedCount = confirmedAgg._sum.totalParticipants ?? 0;

			// Check if confirming this booking would exceed capacity
			if (isTransitioningToConfirmed) {
				if (calendarLock.status === CalendarStatus.CANCELLED) {
					throw new TRPCError({
						code: "PRECONDITION_FAILED",
						message: "Cannot confirm a booking for a cancelled trip date",
					});
				}

				const potentialTotal =
					currentConfirmedCount + booking.totalParticipants;
				if (potentialTotal > calendarLock.places) {
					throw new TRPCError({
						code: "CONFLICT",
						message: `Overbooking blocked. Capacity: ${calendarLock.places}, currently confirmed: ${currentConfirmedCount}, booking size: ${booking.totalParticipants}`,
					});
				}

				// If capacity is reached exactly, set calendar to FULL
				if (potentialTotal === calendarLock.places) {
					await tx.tripCalendar.update({
						where: { id: calendarId },
						data: { status: CalendarStatus.FULL },
					});
				}
			}

			// If we are freeing up seats from a CONFIRMED booking
			if (isCurrentlyConfirmed && !isTransitioningToConfirmed) {
				const potentialTotal = currentConfirmedCount; // this booking is removed from the confirmed count
				if (potentialTotal < calendarLock.places) {
					// If it was marked FULL, restore to ACTIVE
					const calendarCurrentStatus = await tx.tripCalendar.findUnique({
						where: { id: calendarId },
						select: { status: true },
					});

					if (calendarCurrentStatus?.status === CalendarStatus.FULL) {
						await tx.tripCalendar.update({
							where: { id: calendarId },
							data: { status: CalendarStatus.ACTIVE },
						});
					}
				}
			}

			// 4. Refund calculation (cancellation policy checks)
			let metadata: string | undefined;
			if (isCurrentlyConfirmed && toStatus === BookingStatus.CANCELLED) {
				const now = new Date();
				const daysDiff = Math.ceil(
					(booking.calendar.startingDate.getTime() - now.getTime()) /
						(1000 * 60 * 60 * 24),
				);

				// Fetch cancellation policies
				const policies = await tx.cancellationPolicy.findMany({
					where: { tripId: booking.calendar.tripId },
					orderBy: { daysBefore: "desc" },
				});

				// Find the matching policy rule
				// The policy applies if the guest cancels at least policy.daysBefore prior to the starting date.
				// We find the largest daysBefore that is <= daysDiff
				const matchedPolicy = policies.find((p) => daysDiff >= p.daysBefore);

				const refundPercent = matchedPolicy
					? new Prisma.Decimal(matchedPolicy.refundPercent)
					: new Prisma.Decimal(0);
				const refundAmount = booking.totalAmount.mul(refundPercent).div(100);

				metadata = JSON.stringify({
					daysBeforeDeparture: daysDiff,
					refundPercent: refundPercent.toString(),
					refundAmount: refundAmount.toString(),
				});
			}

			// 5. Apply status change and log status event
			const updatedBooking = await tx.booking.update({
				where: { id: bookingId },
				data: { status: toStatus },
			});

			await tx.bookingStatusEvent.create({
				data: {
					bookingId,
					fromStatus,
					toStatus,
					actorType: ActorType.ORG_MEMBER,
					actorId,
					reason: reason || `Status changed from ${fromStatus} to ${toStatus}`,
					metadata,
				},
			});

			return updatedBooking;
		});
	},

	async listClients(
		organizationId: string,
		filters?: {
			search?: string;
		},
	) {
		const bookings = await prisma.booking.findMany({
			where: {
				calendar: {
					trip: {
						organizationId,
					},
				},
				...(filters?.search && {
					OR: [
						{
							fullName: {
								contains: filters.search,
								mode: "insensitive",
							},
						},
						{
							phone: {
								contains: filters.search,
							},
						},
						{
							email: {
								contains: filters.search,
								mode: "insensitive",
							},
						},
					],
				}),
			},
			select: {
				id: true,
				fullName: true,
				phone: true,
				email: true,
				createdAt: true,
				status: true,
				totalParticipants: true,
				totalAmount: true,
			},
			orderBy: {
				createdAt: "desc",
			},
		});

		const clients = new Map<
			string,
			{
				id: string;
				fullName: string;
				phone: string;
				email: string | null;
				bookingsCount: number;
				totalSpent: Prisma.Decimal;
				lastBookingAt: Date;
			}
		>();

		for (const booking of bookings) {
			const key = booking.phone;

			const existing = clients.get(key);

			if (!existing) {
				clients.set(key, {
					id: booking.id,
					fullName: booking.fullName,
					phone: booking.phone,
					email: booking.email,
					bookingsCount: 1,
					totalSpent: booking.totalAmount,
					lastBookingAt: booking.createdAt,
				});
			} else {
				existing.bookingsCount++;
				existing.totalSpent = existing.totalSpent.add(booking.totalAmount);

				// keep latest name/email
				if (booking.createdAt > existing.lastBookingAt) {
					existing.fullName = booking.fullName;
					existing.email = booking.email;
					existing.lastBookingAt = booking.createdAt;
				}
			}
		}

		return [...clients.values()].sort(
			(a, b) => b.lastBookingAt.getTime() - a.lastBookingAt.getTime(),
		);
	},
};
