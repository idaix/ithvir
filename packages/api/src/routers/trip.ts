import prisma, { ItineraryType, MediaType } from "@ithvir/db";
import { organizationProcedure, publicProcedure, router } from "../index";
import { generateUploadUrl, getStorageEnv } from "@ithvir/storage";
import z from "zod";
import { TRPCError } from "@trpc/server";

export const tripRouter = router({
  getAll: publicProcedure.query(async () => {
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
  }),

  getByOrganization: organizationProcedure.query(async ({ ctx }) => {
    const organizationId = ctx.session.session.activeOrganizationId;

    if (!organizationId) {
      throw new TRPCError({
        code: "FORBIDDEN",
        message: "You must be part of an organization to view trips",
      });
    }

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
  }),

  getById: publicProcedure
    .input(z.object({ id: z.string() }))
    .query(async ({ input }) => {
      const trip = await prisma.trip.findUnique({
        where: { id: input.id },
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
    }),

  createByTitle: organizationProcedure
    .input(
      z.object({
        title: z.string().min(1),
      }),
    )
    .mutation(async ({ input, ctx }) => {
      const organizationId = ctx.session.session.activeOrganizationId;
      if (!organizationId) {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "You must be part of an organization to create trips",
        });
      }
      // Generate a unique slug
      const baseSlug = input.title
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/(^-|-$)/g, "")
        .substring(0, 200); // Leave room for timestamp

      const slug = `${baseSlug}-${Date.now()}`;

      try {
        return await prisma.trip.create({
          data: {
            title: input.title.trim(),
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
    }),

  update: organizationProcedure
    .input(
      z.object({
        id: z.string(),
        title: z.string().optional(),
        description: z.string().optional(),
        places: z.number().int().positive().optional(),
        startingDate: z.coerce.date().optional(),
        endingDate: z.coerce.date().optional(),
      }),
    )
    .mutation(async ({ input, ctx }) => {
      const { id, ...data } = input;

      const organizationId = ctx.session.session.activeOrganizationId;

      // Verify ownership
      const trip = await prisma.trip.findUnique({
        where: { id },
        select: { organizationId: true },
      });

      if (!trip || trip.organizationId !== organizationId) {
        throw new Error("Unauthorized");
      }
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
    }),

  // ============================================
  // ITINERARY ENDPOINTS
  // ============================================

  upsertItinerary: organizationProcedure
    .input(
      z.object({
        id: z.string().optional(),
        tripId: z.string(),
        name: z.string(),
        description: z.string().optional(),
        type: z.enum(ItineraryType),
        time: z.preprocess(
          (arg) => (typeof arg === "string" ? new Date(arg) : arg),
          z.date(),
        ),
        order: z.number().int().nonnegative().optional(),
        location: z.object({
          id: z.string().optional(),
          city: z.string(),
          address: z.string(),
          longitude: z.number(),
          latitude: z.number(),
        }),
      }),
    )
    .mutation(async ({ input, ctx }) => {
      const {
        id,
        tripId,
        location,
        type,
        order: inputOrder,
        ...itineraryData
      } = input;

      console.log("Hello time", input.time);

      // Verify trip ownership
      const trip = await prisma.trip.findUnique({
        where: { id: tripId },
        select: { organizationId: true },
      });

      if (
        !trip ||
        trip.organizationId !== ctx.session.session.activeOrganizationId
      ) {
        throw new Error("Unauthorized");
      }

      // Calculate order for new items based on type
      let order = inputOrder ?? 0;
      if (!id) {
        const maxOrder = await prisma.tripItinerary.aggregate({
          where: { tripId, type }, // Filter by type!
          _max: { order: true },
        });
        order = (maxOrder._max.order ?? -1) + 1;
      }

      // Find or create location
      let locationRecord = location.id
        ? await prisma.location.findUnique({ where: { id: location.id } })
        : null;

      if (!locationRecord) {
        locationRecord = await prisma.location.create({
          data: {
            city: location.city,
            longitude: location.longitude,
            latitude: location.latitude,
          },
        });
      }

      // Upsert itinerary
      const response = await prisma.tripItinerary.upsert({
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

      return response;
    }),

  deleteItinerary: organizationProcedure
    .input(
      z.object({
        id: z.string(),
      }),
    )
    .mutation(async ({ input, ctx }) => {
      const { id } = input;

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
      const trip = await prisma.trip.findUnique({
        where: { id: itinerary.tripId },
        select: { organizationId: true },
      });

      if (
        !trip ||
        trip.organizationId !== ctx.session.session.activeOrganizationId
      ) {
        throw new TRPCError({
          code: "FORBIDDEN",
          message:
            "You must be part of the owning organization to delete this itinerary",
        });
      }

      // Delete the itinerary (return deleted record)
      const deleted = await prisma.tripItinerary.delete({
        where: { id },
        include: { location: true },
      });

      // Shift orders for remaining items of same trip and type
      const deletedOrder = itinerary.order ?? 0;
      await prisma.tripItinerary.updateMany({
        where: {
          tripId: itinerary.tripId,
          type: itinerary.type,
          order: { gt: deletedOrder },
        },
        data: { order: { decrement: 1 } },
      });

      return deleted;
    }),

  upsertPrices: organizationProcedure
    .input(
      z.object({
        tripId: z.string(),
        prices: z.array(
          z.object({
            id: z.string().optional(),
            name: z.string().min(1),
            price: z.number().min(0),
          })
        ),
      })
    )
    .mutation(async ({ input, ctx }) => {
      const { tripId, prices } = input;

      // Verify trip ownership
      const trip = await prisma.trip.findUnique({
        where: { id: tripId },
        select: { organizationId: true },
      });

      if (!trip || trip.organizationId !== ctx.session.session.activeOrganizationId) {
        throw new TRPCError({ code: "FORBIDDEN", message: "Unauthorized" });
      }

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
    }),

  createMediaPresignedUrl: organizationProcedure
    .input(z.object({
      tripId: z.string(),
      fileName: z.string(),
      contentType: z.string(),
    }))
    .mutation(async ({ input, ctx }) => {
      const { tripId, fileName, contentType } = input;

      // Verify trip ownership
      const trip = await prisma.trip.findUnique({
        where: { id: tripId },
        select: { organizationId: true },
      });

      if (!trip || trip.organizationId !== ctx.session.session.activeOrganizationId) {
        throw new TRPCError({ code: "FORBIDDEN", message: "Unauthorized" });
      }

      // Generate a safe object key
      const safeFileName = fileName.replace(/[^a-zA-Z0-9.-]/g, "_");
      const key = `trips/${tripId}/media/${Date.now()}-${safeFileName}`;
      
      const uploadUrl = await generateUploadUrl(key, contentType);
      const env = getStorageEnv();
      const downloadEndpoint = env.GARAGE_S3_PUBLIC_URL || `${env.GARAGE_S3_ENDPOINT}/${env.GARAGE_S3_BUCKET}`;
      const publicUrl = `${downloadEndpoint}/${key}`;

      return { uploadUrl, key, publicUrl };
    }),

  upsertMedias: organizationProcedure
    .input(
      z.object({
        tripId: z.string(),
        medias: z.array(
          z.object({
            url: z.string(),
            alt: z.string().optional(),
            type: z.nativeEnum(MediaType),
            order: z.number().int(),
          })
        ),
      })
    )
    .mutation(async ({ input, ctx }) => {
      const { tripId, medias } = input;

      // Verify trip ownership
      const trip = await prisma.trip.findUnique({
        where: { id: tripId },
        select: { organizationId: true },
      });

      if (!trip || trip.organizationId !== ctx.session.session.activeOrganizationId) {
        throw new TRPCError({ code: "FORBIDDEN", message: "Unauthorized" });
      }

      // Sync medias using transaction: delete all existing, insert new ones
      await prisma.$transaction(async (tx) => {
        await tx.tripMedia.deleteMany({
          where: { tripId },
        });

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
    }),
});

function groupItineraries<T extends { type: ItineraryType }>(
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
