import prisma from "@ithvir/db";
import { organizationProcedure, publicProcedure, router } from "../index";
import z from "zod";
import { TRPCError } from "@trpc/server";

export const tripRouter = router({
  getAll: publicProcedure.query(async () => {
    return await prisma.trip.findMany({
      orderBy: {
        createdAt: "asc",
      },
      include: {
        destinations: {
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

    return await prisma.trip.findMany({
      where: {
        organizationId,
      },
      orderBy: {
        createdAt: "desc",
      },
      include: {
        destinations: {
          include: { location: true },
          orderBy: { order: "asc" },
        },
        prices: true,
        medias: { orderBy: { order: "asc" } },
        organization: true,
      },
    });
  }),

  getById: publicProcedure
    .input(z.object({ id: z.string() }))
    .query(async ({ input }) => {
      return await prisma.trip.findUnique({
        where: { id: input.id },
        include: {
          destinations: {
            include: { location: true },
            orderBy: { order: "asc" },
          },
          prices: true,
          medias: { orderBy: { order: "asc" } },
          organization: true,
        },
      });
    }),

  createByTitle: organizationProcedure
    .input(
      z.object({
        title: z.string().min(1),
      }),
    )
    .mutation(async ({ input, ctx }) => {
      const organizationId = ctx.session.session.activeOrganizationId;

      console.log("LOG THE SESSION", ctx.session.session);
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
});
