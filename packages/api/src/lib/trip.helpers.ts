import prisma, { ItineraryType, TripStatus } from "@ithvir/db";
import { TRPCError } from "@trpc/server";

export type LocationType = {
  id?: string;
  city: string;
  address: string;
  longitude: number;
  latitude: number;
};

export function generateSlug(title: string): string {
  const base = title
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "")
    .substring(0, 200);

  return `${base}-${Date.now()}`;
}

export function groupItineraries<T extends { type: ItineraryType }>(
  itineraries: T[],
): Record<ItineraryType, T[]> {
  const grouped = {
    MEETING_POINT: [],
    DROP_OFF_POINT: [],
    DESTINATION: [],
  } as Record<ItineraryType, T[]>;

  for (const itinerary of itineraries) {
    grouped[itinerary.type].push(itinerary);
  }

  return grouped;
}

// Auth guard
export async function assertTripOwner(
  tripId: string,
  organizationId: string,
): Promise<void> {
  const trip = await prisma.trip.findUnique({
    where: { id: tripId },
    select: { organizationId: true },
  });

  if (!trip) {
    console.warn("[assertTripOwner] Trip not found", {
      tripId,
      organizationId,
    });
    throw new TRPCError({
      code: "FORBIDDEN",
      message: "You are not authorized to modify this trip",
    });
  }

  if (trip.organizationId !== organizationId) {
    console.warn("[assertTripOwner] Organization mismatch", {
      tripId,
      requestingOrganizationId: organizationId,
      tripOrganizationId: trip.organizationId,
    });
    throw new TRPCError({
      code: "FORBIDDEN",
      message: "You are not authorized to modify this trip",
    });
  }

  console.debug("[assertTripOwner] Authorization successful", {
    tripId,
    organizationId,
  });
}

export async function findOrCreateLocation(location: LocationType) {
  if (location.id) {
    const existing = await prisma.location.findUnique({
      where: { id: location.id },
    });
    if (existing) return existing;
  }

  return await prisma.location.create({
    data: {
      city: location.city,
      longitude: location.longitude,
      latitude: location.latitude,
    },
  });
}

export async function calculateNextOrder(tripId: string, type: ItineraryType) {
  const maxOrder = await prisma.tripLocation.aggregate({
    where: { tripId, type }, // Filter by type!
    _max: { order: true },
  });

  return (maxOrder._max.order ?? -1) + 1;
}

// ─── Publish helpers ─────────────────────────────────────────────────────────

export function buildPublicUrl(orgSlug: string, tripSlug: string): string {
  return `/${orgSlug}/${tripSlug}`;
}

/**
 * Fetches a trip by org slug + trip slug and asserts it is currently PUBLISHED.
 * Throws NOT_FOUND for missing or non-published trips (no information leakage).
 */
export async function assertTripPublished(
  organizationSlug: string,
  tripSlug: string,
) {
  const trip = await prisma.trip.findFirst({
    where: {
      slug: tripSlug,
      organization: { slug: organizationSlug },
    },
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

  if (!trip || trip.status !== TripStatus.PUBLISHED) {
    throw new TRPCError({
      code: "NOT_FOUND",
      message: "Trip not found",
    });
  }

  return trip;
}
