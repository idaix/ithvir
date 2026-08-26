import { BookingStatus } from "@ithvir/db";
import { organizationProcedure, publicProcedure, router } from "../index";
import z from "zod";
import { BookingService } from "../services/booking.service";

export const bookingRouter = router({
  create: publicProcedure
    .input(
      z.object({
        calendarId: z.string(),
        fullName: z.string().min(1, "Name is required"),
        phone: z.string().min(1, "Phone is required"),
        email: z.email("Invalid email address"),
        participants: z.array(
          z.object({
            priceId: z.string(),
            quantity: z.number().int().nonnegative(),
          }),
        ),
        addons: z.array(
          z.object({
            addonId: z.string(),
            quantity: z.number().int().nonnegative(),
          }),
        ),
      }),
    )
    .mutation(async ({ input }) => {
      return await BookingService.create(input);
    }),

  getById: organizationProcedure
    .input(z.object({ id: z.string() }))
    .query(async ({ input, ctx }) => {
      return await BookingService.getById(input.id, ctx.organization.id);
    }),

  listByOrganization: organizationProcedure
    .input(
      z
        .object({
          status: z.enum(BookingStatus).optional(),
        })
        .optional(),
    )
    .query(async ({ input, ctx }) => {
      return await BookingService.listByOrganization(ctx.organization.id, {
        status: input?.status,
      });
    }),

  listClients: organizationProcedure
    .input(
      z
        .object({
          search: z.string().trim().optional(),
        })
        .optional(),
    )
    .query(async ({ input, ctx }) => {
      return await BookingService.listClients(ctx.organization.id, {
        search: input?.search,
      });
    }),

  updateStatus: organizationProcedure
    .input(
      z.object({
        bookingId: z.string(),
        toStatus: z.enum(BookingStatus),
        reason: z.string().optional(),
      }),
    )
    .mutation(async ({ input, ctx }) => {
      await BookingService.getById(input.bookingId, ctx.organization.id);

      return await BookingService.updateStatus({
        bookingId: input.bookingId,
        toStatus: input.toStatus,
        actorId: ctx.session.user.id,
        reason: input.reason,
      });
    }),
});
