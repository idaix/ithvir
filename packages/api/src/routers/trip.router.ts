import { ItineraryType, MediaType } from "@ithvir/db";
import z from "zod";
import { organizationProcedure, publicProcedure, router } from "../index";
import {
	TripAddonService,
	TripPreviewService,
	TripService,
} from "../services/trip.service";
import { TripStatsService } from "../services/trip-stats.service";
import { TripViewService } from "../services/trip-view.service";

export const tripRouter = router({
	getByOrganization: organizationProcedure.query(async ({ ctx }) => {
		return await TripService.getByOrganization(ctx.organization.id);
	}),
	getByOrganizationBasic: organizationProcedure.query(async ({ ctx }) => {
		return await TripService.getByOrganizationBasic(ctx.organization.id);
	}),

	getDashboardStats: organizationProcedure.query(async ({ ctx }) => {
		return await TripStatsService.getByOrganization(ctx.organization.id);
	}),
	getCalendarOv: organizationProcedure.query(async ({ ctx }) => {
		return await TripStatsService.getCalendarOverview(ctx.organization.id);
	}),
	getMonthlyViews: organizationProcedure.query(async ({ ctx }) => {
		return await TripStatsService.getMonthlyViewCounts(ctx.organization.id);
	}),

	getByTripId: organizationProcedure
		.input(z.object({ id: z.string() }))
		.query(async ({ input, ctx }) => {
			return await TripService.getByTripId(input.id, ctx.organization.id);
		}),

	createByTitle: organizationProcedure
		.input(
			z.object({
				title: z.string().min(1),
			}),
		)
		.mutation(async ({ input, ctx }) => {
			return await TripService.createByTitle(input.title, ctx.organization.id);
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
			return TripService.update(input, ctx.organization.id);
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
			return TripService.upsertItinerary(input, ctx.organization.id);
		}),

	deleteItinerary: organizationProcedure
		.input(
			z.object({
				id: z.string(),
			}),
		)
		.mutation(async ({ input, ctx }) => {
			return TripService.deleteItinerary(input.id, ctx.organization.id);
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
			return TripService.upsertPrices(input, ctx.organization.id);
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
			return TripAddonService.upsert(input, ctx.organization.id);
		}),

	deleteAddon: organizationProcedure
		.input(z.object({ id: z.string() }))
		.mutation(async ({ input, ctx }) => {
			return TripAddonService.delete(input.id, ctx.organization.id);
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
			return await TripService.createMediaPresignedUrl(
				input.tripId,
				input.fileName,
				input.contentType,
				ctx.organization.id,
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
			return await TripService.upsertMedias(input, ctx.organization.id);
		}),

	archive: organizationProcedure
		.input(z.object({ tripId: z.string() }))
		.mutation(async ({ input, ctx }) => {
			return TripService.archive(input.tripId, ctx.organization.id);
		}),

	// ============================================
	// PUBLISH PROCEDURES
	// ============================================

	checkPublishReadiness: organizationProcedure
		.input(z.object({ tripId: z.string() }))
		.query(async ({ input, ctx }) => {
			return TripService.checkPublishReadiness(
				input.tripId,
				ctx.organization.id,
			);
		}),

	publish: organizationProcedure
		.input(z.object({ tripId: z.string() }))
		.mutation(async ({ input, ctx }) => {
			return TripService.publish(input.tripId, ctx.organization.id);
		}),

	unpublish: organizationProcedure
		.input(z.object({ tripId: z.string() }))
		.mutation(async ({ input, ctx }) => {
			return TripService.unpublish(input.tripId, ctx.organization.id);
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

	recordView: publicProcedure
		.input(
			z.object({
				organizationSlug: z.string(),
				tripSlug: z.string(),
				sessionId: z.string().max(200).nullish(),
				referrer: z.string().max(2000).nullish(),
			}),
		)
		.mutation(async ({ input, ctx }) => {
			return TripViewService.record({
				organizationSlug: input.organizationSlug,
				tripSlug: input.tripSlug,
				sessionId: input.sessionId,
				referrer: input.referrer,
				ip: ctx.request.ip,
				userAgent: ctx.request.userAgent,
			});
		}),

	generatePreviewToken: organizationProcedure
		.input(z.object({ tripId: z.string() }))
		.mutation(async ({ input, ctx }) => {
			const token = await TripPreviewService.generateToken(
				input.tripId,
				ctx.organization.id,
			);
			return { token };
		}),

	getPreview: publicProcedure
		.input(z.object({ token: z.string() }))
		.query(async ({ input }) => {
			return TripPreviewService.getPreview(input.token);
		}),
});
