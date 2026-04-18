import prisma, { ItineraryType, MediaType } from "@ithvir/db";
import {
  assertTripOwner,
  calculateNextOrder,
  findOrCreateLocation,
  generateSlug,
  groupItineraries,
  type LocationType,
} from "../lib/trip.helpers";
import { TRPCError } from "@trpc/server";
import { generateUploadUrl, getStorageEnv } from "@ithvir/storage";

type UpdateTripInput = {
  id: string;
  title?: string | undefined;
  description?: string | undefined;
  places?: number | undefined;
  startingDate?: Date | undefined;
  endingDate?: Date | undefined;
};
export type UpsertItineraryInput = {
  id?: string;
  tripId: string;
  name: string;
  description?: string;
  type: ItineraryType;
  time: Date;
  order?: number;
  location: LocationType;
};

export type UpsertPricesInput = {
  tripId: string;
  prices: { id?: string; name: string; price: number }[];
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
        itineraries: {
          include: { location: true },
          orderBy: { order: "asc" },
        },
        prices: true,
        medias: { orderBy: { order: "asc" } },
        organization: true,
      },
    });
  },

  async getByOrganization(organizationId: string) {
    const trips = await prisma.trip.findMany({
      where: {
        organizationId,
      },
      orderBy: {
        createdAt: "desc",
      },
      include: {
        itineraries: {
          include: { location: true },
          orderBy: { order: "asc" },
        },
        prices: true,
        medias: { orderBy: { order: "asc" } },
        organization: true,
      },
    });

    return trips.map((trip) => ({
      ...trip,
      itineraries: groupItineraries(trip.itineraries),
    }));
  },

  async getByTripId(tripId: string) {
    const trip = await prisma.trip.findUnique({
      where: { id: tripId },
      include: {
        itineraries: {
          include: { location: true },
          orderBy: { order: "asc" },
        },
        prices: true,
        medias: { orderBy: { order: "asc" } },
        organization: true,
      },
    });

    if (!trip) return null;

    return { ...trip, itineraries: groupItineraries(trip.itineraries) };
  },

  async createByTitle(title: string, organizationId: string) {
    const slug = generateSlug(title);

    try {
      return await prisma.trip.create({
        data: {
          title: title.trim(),
          slug,
          description: "",
          places: 0,
          startingDate: new Date(),
          endingDate: new Date(),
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

    return await prisma.tripItinerary.upsert({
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
    const itinerary = await prisma.tripItinerary.findUnique({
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
    assertTripOwner(id, organizationId);

    // Delete the itinerary (return deleted record)
    const deleted = await prisma.tripItinerary.delete({
      where: { id },
      include: { location: true },
    });

    // Shift orders for remaining items of same trip and type
    await prisma.tripItinerary.updateMany({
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
    assertTripOwner(tripId, organizationId);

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
    assertTripOwner(tripId, organizationId);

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
};
