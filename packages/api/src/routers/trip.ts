import prisma from "@ithvir/db";
import { organizationProcedure, publicProcedure, router } from "../index";
import z from "zod";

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

  create: organizationProcedure
    .input(
      z.object({
        title: z.string().min(1),
      })
    )
    .mutation(async ({ input, ctx }) => {
      const organizationId = ctx.session.session.activeOrganizationId;

      if (!organizationId) {
        return;
      }

      const slug = input.title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/(^-|-$)/g, "");

      return await prisma.trip.create({
        data: {
          title: input.title,
          slug: `${slug}-${Date.now()}`,
          description: "",
          places: 0,
          startingDate: new Date(),
          endingDate: new Date(),
          status: "DRAFT",
          organizationId: organizationId,
        },
      });
    }),
});
