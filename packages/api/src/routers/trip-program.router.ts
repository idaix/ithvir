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
        description: z.string().optional(),
        imageUrl: z.string().optional(),
        itineraryId: z.string().optional(),
        locationId: z.string().optional(),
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
});
