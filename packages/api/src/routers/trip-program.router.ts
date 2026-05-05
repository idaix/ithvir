import { organizationProcedure, publicProcedure, router } from "../index";
import z from "zod";
import { TripProgramService } from "../services/trip.service";

export const tripProgramRouter = router({
  getByTripId: publicProcedure
    .input(z.object({ tripId: z.string() }))
    .query(async ({ input }) => {
      return await TripProgramService.getByTripId(input.tripId);
    }),

  upsert: organizationProcedure
    .input(
      z.object({
        tripId: z.string(),
        dayNumber: z.number().int().positive(),
        title: z.string().min(1),
      })
    )
    .mutation(async ({ input, ctx }) => {
      const organizationId = ctx.session.session.activeOrganizationId as string;
      return await TripProgramService.upsert(input, organizationId);
    }),

  delete: organizationProcedure
    .input(z.object({ id: z.string() }))
    .mutation(async ({ input, ctx }) => {
      const organizationId = ctx.session.session.activeOrganizationId as string;
      return await TripProgramService.delete(input.id, organizationId);
    }),

  // ─── Itinerary segment endpoints ─────────────────────────────────────────────

  upsertItinerary: organizationProcedure
    .input(
      z.object({
        id: z.string().optional(),
        programId: z.string(),
        title: z.string().optional(),
        description: z.string().optional(),
        time: z.preprocess(
          (arg) => (typeof arg === "string" ? new Date(arg) : arg),
          z.date().optional(),
        ),
        locationId: z.string(),
        order: z.number().int().nonnegative().optional(),
      })
    )
    .mutation(async ({ input, ctx }) => {
      const organizationId = ctx.session.session.activeOrganizationId as string;
      return await TripProgramService.upsertItinerary(input, organizationId);
    }),

  deleteItinerary: organizationProcedure
    .input(z.object({ id: z.string() }))
    .mutation(async ({ input, ctx }) => {
      const organizationId = ctx.session.session.activeOrganizationId as string;
      return await TripProgramService.deleteItinerary(input.id, organizationId);
    }),
});
