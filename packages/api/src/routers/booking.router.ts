import { BookingStatus } from "@ithvir/db";
import { organizationProcedure, publicProcedure, router } from "../index";
import z from "zod";
import { TRPCError } from "@trpc/server";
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
      const organizationId = ctx.session.session.activeOrganizationId;
      if (!organizationId) {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "You must be part of an organization to view bookings",
        });
      }

      return await BookingService.getById(input.id, organizationId);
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
      const organizationId = ctx.session.session.activeOrganizationId;
      if (!organizationId) {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "You must be part of an organization to view bookings",
        });
      }

      return await BookingService.listByOrganization(organizationId, {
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
      const organizationId = ctx.session.session.activeOrganizationId;

      if (!organizationId) {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "You must be part of an organization to view clients",
        });
      }

      return await BookingService.listClients(organizationId, {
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
      const organizationId = ctx.session.session.activeOrganizationId;
      if (!organizationId) {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "You must be part of an organization to update bookings",
        });
      }

      // Check if user has access to this booking first (will throw FORBIDDEN if not)
      await BookingService.getById(input.bookingId, organizationId);

      return await BookingService.updateStatus({
        bookingId: input.bookingId,
        toStatus: input.toStatus,
        actorId: ctx.session.user.id,
        reason: input.reason,
      });
    }),
});
