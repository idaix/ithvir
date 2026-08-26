import { CalendarStatus } from "@ithvir/db";
import { organizationProcedure, publicProcedure, router } from "../index";
import z from "zod";
import { TripCalendarService } from "../services/trip.service";

const timeStringSchema = z
  .string()
  .regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Must be in HH:mm format")
  .optional();

export const tripCalendarRouter = router({
  getByTripId: publicProcedure
    .input(z.object({ tripId: z.string() }))
    .query(async ({ input }) => {
      return await TripCalendarService.getByTripId(input.tripId);
    }),

  create: organizationProcedure
    .input(
      z.object({
        tripId: z.string(),
        startingDate: z.coerce.date(),
        places: z.number().int().positive(),
        activityStartTime: timeStringSchema,
        activityEndTime: timeStringSchema,
        status: z.nativeEnum(CalendarStatus).optional(),
      }),
    )
    .mutation(async ({ input, ctx }) => {
      return await TripCalendarService.create(input, ctx.organization.id);
    }),

  update: organizationProcedure
    .input(
      z.object({
        id: z.string(),
        startingDate: z.coerce.date().optional(),
        endingDate: z.coerce.date().optional(),
        places: z.number().int().positive().optional(),
        activityStartTime: timeStringSchema.or(z.null()),
        activityEndTime: timeStringSchema.or(z.null()),
        status: z.nativeEnum(CalendarStatus).optional(),
      }),
    )
    .mutation(async ({ input, ctx }) => {
      return await TripCalendarService.update(input, ctx.organization.id);
    }),

  delete: organizationProcedure
    .input(z.object({ id: z.string() }))
    .mutation(async ({ input, ctx }) => {
      return await TripCalendarService.delete(input.id, ctx.organization.id);
    }),
});
