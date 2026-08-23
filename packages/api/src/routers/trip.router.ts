import { ItineraryType, MediaType } from "@ithvir/db";
import { organizationProcedure, publicProcedure, router } from "../index";
import z from "zod";
import { TRPCError } from "@trpc/server";
import {
  TripPreviewService,
  TripService,
  TripAddonService,
} from "../services/trip.service";

export const tripRouter = router({
  getAll: publicProcedure.query(async () => {
    return await TripService.getAll();
  }),

  getByOrganization: organizationProcedure.query(async ({ ctx }) => {
    const organizationId = ctx.session.session.activeOrganizationId;

    if (!organizationId) {
      throw new TRPCError({
        code: "FORBIDDEN",
        message: "You must be part of an organization to view trips",
      });
    }

    return await TripService.getByOrganization(organizationId);
  }),
  getByOrganizationBasic: organizationProcedure.query(async ({ ctx }) => {
    const organizationId = ctx.session.session.activeOrganizationId;

    if (!organizationId) {
      throw new TRPCError({
        code: "FORBIDDEN",
        message: "You must be part of an organization to view trips",
      });
    }

    return await TripService.getByOrganizationBasic(organizationId);
  }),

  getByTripId: publicProcedure
    .input(z.object({ id: z.string() }))
    .query(async ({ input }) => {
      return await TripService.getByTripId(input.id);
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

      return await TripService.createByTitle(input.title, organizationId);
    }),

  update: organizationProcedure
    .input(
      z.object({
        id: z.string(),
        title: z.string().optional(),
        description: z.string().optional(),
        numberOfDays: z.number().int().min(1).optional(),
        included: z.string().nullable().optional(),
        excluded: z.string().nullable().optional(),
      }),
    )
    .mutation(async ({ input, ctx }) => {
      const organizationId = ctx.session.session.activeOrganizationId as string;

      return TripService.update(input, organizationId);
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
      // Verify ownership
      const organizationId = ctx.session.session.activeOrganizationId as string;

      return TripService.upsertItinerary(input, organizationId);
    }),

  deleteItinerary: organizationProcedure
    .input(
      z.object({
        id: z.string(),
      }),
    )
    .mutation(async ({ input, ctx }) => {
      const organizationId = ctx.session.session.activeOrganizationId as string;
      return TripService.deleteItinerary(input.id, organizationId);
    }),

  upsertPrices: organizationProcedure
    .input(
      z.object({
        tripId: z.string(),
        prices: z.array(
          z.object({
            id: z.string().optional(),
            name: z.enum(["Adult", "Child", "Infant"]),
            price: z.number().min(0),
            minAge: z.number().int().min(0).nullable().optional(),
            maxAge: z.number().int().min(0).nullable().optional(),
          }),
        ),
      }),
    )
    .mutation(async ({ input, ctx }) => {
      const organizationId = ctx.session.session.activeOrganizationId as string;

      return TripService.upsertPrices(input, organizationId);
    }),

  upsertAddon: organizationProcedure
    .input(
      z.object({
        id: z.string().optional(),
        tripId: z.string(),
        label: z.string().min(1),
        price: z.number().min(0),
      }),
    )
    .mutation(async ({ input, ctx }) => {
      const organizationId = ctx.session.session.activeOrganizationId as string;
      return TripAddonService.upsert(input, organizationId);
    }),

  deleteAddon: organizationProcedure
    .input(z.object({ id: z.string() }))
    .mutation(async ({ input, ctx }) => {
      const organizationId = ctx.session.session.activeOrganizationId as string;
      return TripAddonService.delete(input.id, organizationId);
    }),

  getTripAddons: publicProcedure
    .input(z.object({ tripId: z.string() }))
    .query(async ({ input }) => {
      return TripAddonService.getByTripId(input.tripId);
    }),

  createMediaPresignedUrl: organizationProcedure
    .input(
      z.object({
        tripId: z.string(),
        fileName: z.string(),
        contentType: z.string(),
      }),
    )
    .mutation(async ({ input, ctx }) => {
      const organizationId = ctx.session.session.activeOrganizationId as string;

      return await TripService.createMediaPresignedUrl(
        input.tripId,
        input.fileName,
        input.contentType,
        organizationId,
      );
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
          }),
        ),
      }),
    )
    .mutation(async ({ input, ctx }) => {
      const organizationId = ctx.session.session.activeOrganizationId as string;
      return await TripService.upsertMedias(input, organizationId);
    }),

  archive: organizationProcedure
    .input(z.object({ tripId: z.string() }))
    .mutation(async ({ input, ctx }) => {
      const organizationId = ctx.session.session.activeOrganizationId as string;
      assertOrgId(organizationId);
      return TripService.archive(input.tripId, organizationId);
    }),

  // ============================================
  // PUBLISH PROCEDURES
  // ============================================

  checkPublishReadiness: organizationProcedure
    .input(z.object({ tripId: z.string() }))
    .query(async ({ input, ctx }) => {
      const organizationId = ctx.session.session.activeOrganizationId as string;
      await assertOrgId(organizationId);
      return TripService.checkPublishReadiness(input.tripId);
    }),

  publish: organizationProcedure
    .input(z.object({ tripId: z.string() }))
    .mutation(async ({ input, ctx }) => {
      const organizationId = ctx.session.session.activeOrganizationId as string;
      await assertOrgId(organizationId);
      return TripService.publish(input.tripId, organizationId);
    }),

  unpublish: organizationProcedure
    .input(z.object({ tripId: z.string() }))
    .mutation(async ({ input, ctx }) => {
      const organizationId = ctx.session.session.activeOrganizationId as string;
      await assertOrgId(organizationId);
      return TripService.unpublish(input.tripId, organizationId);
    }),

  getPublished: publicProcedure
    .input(
      z.object({
        organizationSlug: z.string(),
        tripSlug: z.string(),
      }),
    )
    .query(async ({ input }) => {
      return TripService.getPublished(input.organizationSlug, input.tripSlug);
    }),

  getPublishedByOrganization: publicProcedure
    .input(
      z.object({
        organizationSlug: z.string(),
      }),
    )
    .query(async ({ input }) => {
      return TripService.getPublishedByOrganization(input.organizationSlug);
    }),

  generatePreviewToken: organizationProcedure
    .input(z.object({ tripId: z.string() }))
    .mutation(async ({ input, ctx }) => {
      const organizationId = ctx.session.session.activeOrganizationId as string;
      await assertOrgId(organizationId);
      const token = await TripPreviewService.generateToken(
        input.tripId,
        organizationId,
      );
      return { token };
    }),

  getPreview: publicProcedure
    .input(z.object({ token: z.string() }))
    .query(async ({ input }) => {
      return TripPreviewService.getPreview(input.token);
    }),
});

// ─── Helpers ──────────────────────────────────────────────────────────────────

function assertOrgId(organizationId: string | null | undefined): void {
  if (!organizationId) {
    throw new TRPCError({
      code: "FORBIDDEN",
      message: "You must be part of an organization",
    });
  }
}
