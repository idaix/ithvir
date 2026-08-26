import prisma, {
  CalendarStatus,
  ItineraryType,
  MediaType,
  Prisma,
} from "@ithvir/db";
import {
  assertTripOwner,
  assertTripPublished,
  buildPublicUrl,
  calculateNextOrder,
  findOrCreateLocation,
  generateSlug,
  groupItineraries,
  type LocationType,
} from "../lib/trip.helpers";
import { TRPCError } from "@trpc/server";
import { generateUploadUrl, getStorageEnv } from "@ithvir/storage";

// slug is intentionally excluded — it is locked on first publish and must never be mutated via update
type UpdateTripInput = {
  id: string;
  title?: string | undefined;
  description?: string | undefined;
  numberOfDays?: number | undefined;
};
export type UpsertItineraryInput = {
  id?: string;
  tripId: string;
  name: string;
  description?: string;
  type: ItineraryType;
  // time: Date;
  order?: number;
  location: LocationType;
};

export type UpsertPricesInput = {
  tripId: string;
  prices: {
    id?: string;
    name: string;
    price: number;
    minAge?: number | null;
    maxAge?: number | null;
  }[];
};

export type UpsertMediasInput = {
  tripId: string;
  medias: { url: string; alt?: string; type: MediaType; order: number }[];
};

export const TripService = {
  async getAll() {
    return await prisma.trip.findMany({
      orderBy: {
        createdAt: "asc",
      },
      include: {
        locations: {
          include: { location: true },
          orderBy: { order: "asc" },
        },
        prices: true,
        addons: true,
        medias: { orderBy: { order: "asc" } },
        organization: true,
      },
    });
  },

  async getByOrganization(organizationId: string, includeArchived?: boolean) {
    const trips = await prisma.trip.findMany({
      where: {
        organizationId,
        status: includeArchived ? undefined : { not: "ARCHIVED" },
      },
      orderBy: {
        createdAt: "desc",
      },
      include: {
        locations: {
          include: { location: true },
          orderBy: { order: "asc" },
        },
        prices: true,
        addons: true,
        medias: { orderBy: { order: "asc" } },
        organization: true,
        calendars: {
          orderBy: { startingDate: "asc" },
        },
      },
    });

    return trips.map((trip) => ({
      ...trip,
      locations: groupItineraries(trip.locations),
    }));
  },
  async getByOrganizationBasic(
    organizationId: string,
    includeArchived?: boolean,
  ) {
    return prisma.trip.findMany({
      where: {
        organizationId,
        status: includeArchived ? undefined : { not: "ARCHIVED" },
      },
      orderBy: {
        createdAt: "desc",
      },
      select: {
        id: true,
        title: true,
        slug: true,
        medias: {
          select: {
            url: true,
            alt: true,
          },
          orderBy: {
            order: "asc",
          },
          take: 1,
        },
      },
    });
  },

  async getByTripId(tripId: string) {
    const trip = await prisma.trip.findUnique({
      where: { id: tripId },
      include: {
        locations: {
          include: { location: true },
          orderBy: { order: "asc" },
        },
        prices: true,
        addons: true,
        medias: { orderBy: { order: "asc" } },
        organization: true,
      },
    });

    if (!trip) return null;

    return { ...trip, locations: groupItineraries(trip.locations) };
  },

  async createByTitle(title: string, organizationId: string) {
    const slug = generateSlug(title);

    try {
      return await prisma.trip.create({
        data: {
          title: title.trim(),
          slug,
          description: "",
          status: "DRAFT",
          organizationId,
        },
        include: {
          organization: {
            select: {
              id: true,
              name: true,
            },
          },
        },
      });
    } catch (error) {
      // Type guard for Prisma errors
      if (error && typeof error === "object" && "code" in error) {
        // Handle unique constraint violation on slug
        if (error.code === "P2002") {
          throw new TRPCError({
            code: "CONFLICT",
            message:
              "A trip with this title already exists. Please try a different title.",
          });
        }
      }

      // Re-throw other errors
      throw new TRPCError({
        code: "INTERNAL_SERVER_ERROR",
        message: "Failed to create trip",
      });
    }
  },

  async update(input: UpdateTripInput, organizationId: string) {
    const { id, ...data } = input;

    await assertTripOwner(id, organizationId);

    try {
      return await prisma.trip.update({
        where: { id },
        data,
      });
    } catch (error) {
      // Re-throw other errors
      throw new TRPCError({
        code: "INTERNAL_SERVER_ERROR",
        message: "Failed to update trip",
      });
    }
  },

  // ─── TripService ──────────────────────────────────────────────────────────────

  async archive(tripId: string, organizationId: string) {
    await assertTripOwner(tripId, organizationId);

    const trip = await prisma.trip.findUnique({
      where: { id: tripId },
      select: {
        status: true,
        calendars: {
          select: {
            _count: {
              select: { bookings: true },
            },
          },
        },
      },
    });

    if (!trip) {
      throw new TRPCError({ code: "NOT_FOUND", message: "Trip not found" });
    }

    // Guard: must be unpublished (DRAFT) before archiving.
    // PUBLISHED trips must go through unpublish() first.
    // ARCHIVED trips are already archived — idempotent no-op could be allowed,
    // but an explicit error is clearer for the client.
    if (trip.status === "PUBLISHED") {
      throw new TRPCError({
        code: "PRECONDITION_FAILED",
        message: "Trip must be unpublished before archiving.",
      });
    }

    if (trip.status === "ARCHIVED") {
      throw new TRPCError({
        code: "CONFLICT",
        message: "Trip is already archived.",
      });
    }

    // Guard: block archiving if any booking exists.
    const bookingCount = trip.calendars.reduce(
      (sum, cal) => sum + cal._count.bookings,
      0,
    );
    if (bookingCount > 0) {
      throw new TRPCError({
        code: "PRECONDITION_FAILED",
        message: `Cannot archive a trip with ${bookingCount} existing booking(s).`,
      });
    }

    try {
      return await prisma.trip.update({
        where: { id: tripId },
        data: { status: "ARCHIVED" },
        include: { organization: true },
      });
    } catch (error) {
      // Record disappeared between the findUnique guard and the update
      // (race condition — another request deleted it)
      if (error instanceof Prisma.PrismaClientKnownRequestError) {
        if (error.code === "P2025") {
          throw new TRPCError({
            code: "NOT_FOUND",
            message: "Trip no longer exists.",
          });
        }
      }

      // Database is unreachable / connection pool exhausted
      if (
        error instanceof Prisma.PrismaClientInitializationError ||
        error instanceof Prisma.PrismaClientRustPanicError
      ) {
        // log.error("DB connection failure on archive", { tripId, error });
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Database unavailable. Please try again shortly.",
        });
      }

      throw new TRPCError({
        code: "INTERNAL_SERVER_ERROR",
        message: "Failed to archive trip.",
      });
    }
  },

  // NOTE (trip duplication): When duplication is built, clone the trip in DRAFT
  // status with a new slug (generateSlug + suffix), deep-copy prices/medias/
  // locations/programs/addons, and reset publishedAt/slugLocked/qrCodeUrl to
  // null/false. Calendars should NOT be copied — they are time-specific.

  async upsertItinerary(input: UpsertItineraryInput, organizationId: string) {
    const {
      id,
      tripId,
      location,
      type,
      order: inputOrder,
      ...itineraryData
    } = input;

    await assertTripOwner(tripId, organizationId);

    // Calculate order for new items based on type
    const order = id
      ? (inputOrder ?? 0)
      : await calculateNextOrder(tripId, type);

    // Find or create location
    const locationRecord = await findOrCreateLocation(location);

    return await prisma.tripLocation.upsert({
      where: { id: id || "new" },
      create: {
        tripId,
        locationId: locationRecord.id,
        type,
        order,
        ...itineraryData,
      },
      update: {
        locationId: locationRecord.id,
        type,
        order,
        ...itineraryData,
      },
      include: { location: true },
    });
  },
  async deleteItinerary(id: string, organizationId: string) {
    // Find the itinerary to get tripId, type and order
    const itinerary = await prisma.tripLocation.findUnique({
      where: { id },
      select: { tripId: true, type: true, order: true },
    });

    if (!itinerary) {
      throw new TRPCError({
        code: "NOT_FOUND",
        message: "Itinerary not found",
      });
    }

    // Verify trip ownership
    await assertTripOwner(itinerary.tripId, organizationId);

    // Delete the itinerary (return deleted record)
    const deleted = await prisma.tripLocation.delete({
      where: { id },
      include: { location: true },
    });

    // Shift orders for remaining items of same trip and type
    await prisma.tripLocation.updateMany({
      where: {
        tripId: itinerary.tripId,
        type: itinerary.type,
        order: { gt: itinerary.order ?? 0 },
      },
      data: { order: { decrement: 1 } },
    });

    return deleted;
  },
  async upsertPrices(input: UpsertPricesInput, organizationId: string) {
    const { tripId, prices } = input;
    // Verify trip ownership
    await assertTripOwner(tripId, organizationId);

    await prisma.$transaction(async (tx) => {
      await tx.tripPrice.deleteMany({
        where: { tripId },
      });

      if (prices.length > 0) {
        await tx.tripPrice.createMany({
          data: prices.map((p) => ({
            tripId,
            name: p.name,
            price: p.price,
            minAge: p.minAge ?? null,
            maxAge: p.maxAge ?? null,
          })),
        });
      }
    });

    return { success: true };
  },
  async createMediaPresignedUrl(
    tripId: string,
    fileName: string,
    contentType: string,
    organizationId: string,
  ) {
    await assertTripOwner(tripId, organizationId);

    // Generate a safe object key
    const safeFileName = fileName.replace(/[^a-zA-Z0-9.-]/g, "_");
    const key = `trips/${tripId}/media/${Date.now()}-${safeFileName}`;

    const uploadUrl = await generateUploadUrl(key, contentType);
    const env = getStorageEnv();
    const downloadEndpoint =
      env.GARAGE_S3_PUBLIC_URL ||
      `${env.GARAGE_S3_ENDPOINT}/${env.GARAGE_S3_BUCKET}`;
    const publicUrl = `${downloadEndpoint}/${key}`;

    return { uploadUrl, key, publicUrl };
  },
  async upsertMedias(input: UpsertMediasInput, organizationId: string) {
    const { tripId, medias } = input;

    await assertTripOwner(tripId, organizationId);

    await prisma.$transaction(async (tx) => {
      await tx.tripMedia.deleteMany({ where: { tripId } });
      if (medias.length > 0) {
        await tx.tripMedia.createMany({
          data: medias.map((media) => ({
            tripId,
            url: media.url,
            alt: media.alt ?? null,
            type: media.type,
            order: media.order,
          })),
        });
      }
    });

    return { success: true };
  },

  // ─── Publish flow ───────────────────────────────────────────────────────────────

  async checkPublishReadiness(
    tripId: string,
  ): Promise<{ ready: boolean; missing: string[] }> {
    const trip = await prisma.trip.findUnique({
      where: { id: tripId },
      include: {
        prices: true,
        medias: true,
        locations: true,
        calendars: { where: { status: "ACTIVE" } },
        programs: { include: { itineraries: true } },
      },
    });

    if (!trip) {
      throw new TRPCError({ code: "NOT_FOUND", message: "Trip not found" });
    }

    const missing: string[] = [];

    if (!trip.title?.trim()) missing.push("title");
    if (!trip.description?.trim()) missing.push("description");
    if (trip.prices.length === 0) missing.push("at least one price");
    if (trip.medias.length === 0)
      missing.push("at least one media (cover image)");
    if (trip.calendars.length === 0)
      missing.push("at least one active calendar date");
    if (!trip.locations.some((l) => l.type === "MEETING_POINT")) {
      missing.push("at least one meeting point location");
    }
    const hasItinerary = trip.programs.some((p) => p.itineraries.length > 0);
    if (!hasItinerary)
      missing.push("at least one program day with an itinerary");

    const hasAvailableSchedule = trip.calendars.some(
      (calendar) => calendar.startingDate > new Date(),
    );

    if (!hasAvailableSchedule) missing.push("at least one available schedule");

    return { ready: missing.length === 0, missing };
  },

  async publish(tripId: string, organizationId: string) {
    await assertTripOwner(tripId, organizationId);

    const readiness = await TripService.checkPublishReadiness(tripId);
    if (!readiness.ready) {
      throw new TRPCError({
        code: "BAD_REQUEST",
        message: `Trip is not ready to publish: ${readiness.missing.join(", ")}`,
        cause: readiness.missing,
      });
    }

    const trip = await prisma.trip.findUnique({
      where: { id: tripId },
      include: { organization: true },
    });

    if (!trip) throw new TRPCError({ code: "NOT_FOUND" });

    const publicUrl = buildPublicUrl(trip.organization.slug, trip.slug);

    const published = await prisma.trip.update({
      where: { id: tripId },
      data: {
        status: "PUBLISHED",
        publishedAt: new Date(),
        slugLocked: true,
      },
      include: { organization: true },
    });

    return { ...published, publicUrl };
  },

  async getPublished(organizationSlug: string, tripSlug: string) {
    const trip = await assertTripPublished(organizationSlug, tripSlug);
    const results = {
      ...trip,
      publicUrl: buildPublicUrl(trip.organization.slug, trip.slug),
      calendars: trip.calendars.map((cal) => {
        const confirmedSum = cal.bookings.reduce(
          (sum, b) => sum + b.totalParticipants,
          0,
        );
        const { bookings, ...rest } = cal;
        return {
          ...rest,
          availablePlaces: Math.max(0, cal.places - confirmedSum),
        };
      }),
    };
    return results;
  },

  async unpublish(tripId: string, organizationId: string) {
    await assertTripOwner(tripId, organizationId);
    // slugLocked stays true — slug is permanently locked after first publish
    return prisma.trip.update({
      where: { id: tripId },
      data: { status: "DRAFT", publishedAt: null },
      include: { organization: true },
    });
  },

  async getPublishedByOrganization(organizationSlug: string) {
    const trips = await prisma.trip.findMany({
      where: {
        organization: { slug: organizationSlug },
        status: "PUBLISHED",
      },
      orderBy: {
        publishedAt: "desc",
      },
      include: {
        organization: {
          select: { id: true, name: true, slug: true, logo: true },
        },
        prices: true,
        locations: {
          include: { location: true },
          orderBy: { order: "asc" },
        },
        medias: { orderBy: { order: "asc" } },
        calendars: {
          where: { status: "ACTIVE" },
          orderBy: { startingDate: "asc" },
          include: {
            bookings: {
              where: { status: "CONFIRMED" },
              select: { totalParticipants: true },
            },
          },
        },
      },
    });

    return trips.map((trip) => {
      return {
        ...trip,
        publicUrl: buildPublicUrl(trip.organization.slug, trip.slug),
        calendars: trip.calendars.map((cal) => {
          const confirmedSum = cal.bookings.reduce(
            (sum, b) => sum + b.totalParticipants,
            0,
          );
          const { bookings, ...rest } = cal;
          return {
            ...rest,
            availablePlaces: Math.max(0, cal.places - confirmedSum),
          };
        }),
      };
    });
  },

  async runExpiryCheck(): Promise<{ archived: string[] }> {
    const publishedTrips = await prisma.trip.findMany({
      where: { status: "PUBLISHED" },
      include: {
        calendars: { where: { status: "ACTIVE" } },
      },
    });

    const now = new Date();
    const toArchive: string[] = [];

    for (const trip of publishedTrips) {
      // A trip expires only when ALL active calendars have ended
      const allEnded =
        trip.calendars.length > 0 &&
        trip.calendars.every((cal) => cal.endingDate < now);

      if (allEnded) {
        toArchive.push(trip.id);
      }
    }

    if (toArchive.length > 0) {
      await prisma.trip.updateMany({
        where: { id: { in: toArchive } },
        data: { status: "ARCHIVED" },
      });
    }

    return { archived: toArchive };
  },
};

// ─── TripCalendarService ──────────────────────────────────────────────────────

export type CreateCalendarInput = {
  tripId: string;
  startingDate: Date;
  places: number;
  activityStartTime?: string; // "HH:mm"
  activityEndTime?: string; // "HH:mm"
  status?: CalendarStatus;
};

export type UpdateCalendarInput = {
  id: string;
  startingDate?: Date;
  endingDate?: Date;
  places?: number;
  activityStartTime?: string | null;
  activityEndTime?: string | null;
  status?: CalendarStatus;
};

/**
 * Combines a date with an "HH:mm" time string to produce a full DateTime.
 */
function combineDateAndTime(date: Date, time: string): Date {
  const [hours, minutes] = time.split(":").map(Number);
  const combined = new Date(date);
  combined.setHours(hours as number, minutes, 0, 0);
  return combined;
}

export const TripCalendarService = {
  async getByTripId(tripId: string) {
    return await prisma.tripCalendar.findMany({
      where: { tripId },
      orderBy: { startingDate: "asc" },
    });
  },

  async create(input: CreateCalendarInput, organizationId: string) {
    await assertTripOwner(input.tripId, organizationId);

    // Look up the trip to auto-compute endingDate
    const trip = await prisma.trip.findUnique({
      where: { id: input.tripId },
      select: { numberOfDays: true },
    });
    if (!trip) {
      throw new TRPCError({ code: "NOT_FOUND", message: "Trip not found" });
    }

    const endingDate = new Date(input.startingDate);
    endingDate.setDate(endingDate.getDate() + (trip.numberOfDays - 1));

    return await prisma.tripCalendar.create({
      data: {
        tripId: input.tripId,
        startingDate: input.startingDate,
        endingDate,
        places: input.places,
        activityStartTime: input.activityStartTime
          ? combineDateAndTime(input.startingDate, input.activityStartTime)
          : null,
        activityEndTime: input.activityEndTime
          ? combineDateAndTime(endingDate, input.activityEndTime)
          : null,
        status: input.status ?? "ACTIVE",
      },
    });
  },

  async update(input: UpdateCalendarInput, organizationId: string) {
    const calendar = await prisma.tripCalendar.findUnique({
      where: { id: input.id },
      select: { tripId: true, startingDate: true, endingDate: true },
    });
    if (!calendar) {
      throw new TRPCError({ code: "NOT_FOUND", message: "Calendar not found" });
    }
    await assertTripOwner(calendar.tripId, organizationId);
    const { id, activityStartTime, activityEndTime, ...rest } = input;

    const data: Record<string, unknown> = { ...rest };

    if (activityStartTime !== undefined) {
      data.activityStartTime = activityStartTime
        ? combineDateAndTime(
            rest.startingDate ?? calendar.startingDate,
            activityStartTime,
          )
        : null;
    }
    if (activityEndTime !== undefined) {
      data.activityEndTime = activityEndTime
        ? combineDateAndTime(
            rest.endingDate ?? calendar.endingDate,
            activityEndTime,
          )
        : null;
    }

    return await prisma.tripCalendar.update({ where: { id }, data });
  },

  async delete(id: string, organizationId: string) {
    const calendar = await prisma.tripCalendar.findUnique({
      where: { id },
      select: { tripId: true },
    });
    if (!calendar) {
      throw new TRPCError({ code: "NOT_FOUND", message: "Calendar not found" });
    }
    await assertTripOwner(calendar.tripId, organizationId);
    return await prisma.tripCalendar.delete({ where: { id } });
  },
};

// ─── TripProgramService ───────────────────────────────────────────────────────

export type UpsertProgramInput = {
  tripId: string;
  dayNumber: number;
  title: string;
};

export type UpsertProgramItineraryInput = {
  id?: string;
  programId: string;
  title?: string;
  description?: string;
  time?: Date;
  locationId: string;
  order?: number;
};

export const TripProgramService = {
  async getByTripId(tripId: string) {
    return await prisma.tripProgram.findMany({
      where: { tripId },
      orderBy: { dayNumber: "asc" },
      include: {
        itineraries: {
          orderBy: { order: "asc" },
          include: {
            tripLocation: {
              include: { location: true },
            },
          },
        },
      },
    });
  },

  async upsert(input: UpsertProgramInput, organizationId: string) {
    await assertTripOwner(input.tripId, organizationId);
    const { tripId, dayNumber, title } = input;
    return await prisma.tripProgram.upsert({
      where: { tripId_dayNumber: { tripId, dayNumber } },
      create: { tripId, dayNumber, title },
      update: { title },
      include: {
        itineraries: {
          orderBy: { order: "asc" },
          include: {
            tripLocation: {
              include: { location: true },
            },
          },
        },
      },
    });
  },

  async delete(id: string, organizationId: string) {
    const program = await prisma.tripProgram.findUnique({
      where: { id },
      select: { tripId: true },
    });
    if (!program) {
      throw new TRPCError({
        code: "NOT_FOUND",
        message: "Program day not found",
      });
    }
    await assertTripOwner(program.tripId, organizationId);
    return await prisma.tripProgram.delete({ where: { id } });
  },

  async upsertItinerary(
    input: UpsertProgramItineraryInput,
    organizationId: string,
  ) {
    const program = await prisma.tripProgram.findUnique({
      where: { id: input.programId },
      select: { tripId: true },
    });
    if (!program) {
      throw new TRPCError({
        code: "NOT_FOUND",
        message: "Program not found",
      });
    }
    await assertTripOwner(program.tripId, organizationId);

    const order =
      input.order ??
      ((
        await prisma.tripItinerary.aggregate({
          where: { programId: input.programId },
          _max: { order: true },
        })
      )._max.order ?? -1) + 1;

    const { id, programId, ...data } = input;

    return await prisma.tripItinerary.upsert({
      where: { id: id || "new" },
      create: { programId, order, ...data },
      update: { ...data, order },
      include: {
        tripLocation: {
          include: { location: true },
        },
      },
    });
  },

  async deleteItinerary(id: string, organizationId: string) {
    const itinerary = await prisma.tripItinerary.findUnique({
      where: { id },
      include: { program: { select: { tripId: true } } },
    });
    if (!itinerary) {
      throw new TRPCError({
        code: "NOT_FOUND",
        message: "Itinerary segment not found",
      });
    }
    await assertTripOwner(itinerary.program.tripId, organizationId);

    const deleted = await prisma.tripItinerary.delete({ where: { id } });

    // Re-order remaining itineraries
    await prisma.tripItinerary.updateMany({
      where: {
        programId: itinerary.programId,
        order: { gt: itinerary.order },
      },
      data: { order: { decrement: 1 } },
    });

    return deleted;
  },
};

// ─── TripPreviewService ───────────────────────────────────────────────────────

type PreviewToken = { tripId: string; expiresAt: number };

// In-memory store — tokens do not survive server restarts (acceptable for MVP)
const previewTokenStore = new Map<string, PreviewToken>();

const PREVIEW_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours

export const TripPreviewService = {
  async generateToken(tripId: string, organizationId: string): Promise<string> {
    await assertTripOwner(tripId, organizationId);

    const token = crypto.randomUUID();
    previewTokenStore.set(token, {
      tripId,
      expiresAt: Date.now() + PREVIEW_TTL_MS,
    });

    return token;
  },

  async getPreview(token: string) {
    const entry = previewTokenStore.get(token);

    if (!entry) {
      throw new TRPCError({
        code: "UNAUTHORIZED",
        message: "Invalid or expired preview token",
      });
    }

    if (entry.expiresAt < Date.now()) {
      previewTokenStore.delete(token);
      throw new TRPCError({
        code: "UNAUTHORIZED",
        message: "Preview token has expired",
      });
    }

    const trip = await prisma.trip.findUnique({
      where: { id: entry.tripId },
      include: {
        organization: {
          select: { id: true, name: true, slug: true, logo: true },
        },
        prices: true,
        addons: true,
        locations: {
          include: { location: true },
          orderBy: { order: "asc" },
        },
        medias: { orderBy: { order: "asc" } },
        calendars: {
          where: { status: "ACTIVE" },
          orderBy: { startingDate: "asc" },
          include: {
            bookings: {
              where: { status: "CONFIRMED" },
              select: { totalParticipants: true },
            },
          },
        },
        programs: {
          orderBy: { dayNumber: "asc" },
          include: {
            itineraries: {
              orderBy: { order: "asc" },
              include: {
                tripLocation: { include: { location: true } },
              },
            },
          },
        },
      },
    });

    if (!trip) {
      throw new TRPCError({ code: "NOT_FOUND", message: "Trip not found" });
    }

    return {
      ...trip,
      publicUrl: buildPublicUrl(trip.organization.slug, trip.slug),
      calendars: trip.calendars.map((cal) => {
        const confirmedSum = cal.bookings.reduce(
          (sum, b) => sum + b.totalParticipants,
          0,
        );
        const { bookings, ...rest } = cal;
        return {
          ...rest,
          availablePlaces: Math.max(0, cal.places - confirmedSum),
        };
      }),
    };
  },
};

// ─── TripAddonService ─────────────────────────────────────────────────────────

export type UpsertAddonInput = {
  tripId: string;
  id?: string;
  label: string;
  price: number;
};

export const TripAddonService = {
  async getByTripId(tripId: string) {
    return await prisma.tripAddon.findMany({
      where: { tripId },
      orderBy: { createdAt: "asc" },
    });
  },

  async upsert(input: UpsertAddonInput, organizationId: string) {
    await assertTripOwner(input.tripId, organizationId);
    const { id, tripId, label, price } = input;

    return await prisma.tripAddon.upsert({
      where: { id: id || "new" },
      create: { tripId, label, price },
      update: { label, price },
    });
  },

  async delete(id: string, organizationId: string) {
    const addon = await prisma.tripAddon.findUnique({
      where: { id },
      select: { tripId: true },
    });
    if (!addon) {
      throw new TRPCError({ code: "NOT_FOUND", message: "Addon not found" });
    }
    await assertTripOwner(addon.tripId, organizationId);
    return await prisma.tripAddon.delete({ where: { id } });
  },
};
