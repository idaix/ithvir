import { BookingSource, BookingStatus } from "@ithvir/db";
import z from "zod";
import { organizationProcedure, publicProcedure, router } from "../index";
import { BookingService } from "../services/booking.service";

const createBookingInputSchema = z.object({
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
});

export const bookingRouter = router({
	create: publicProcedure
		.input(createBookingInputSchema)
		.mutation(async ({ input }) => {
			return await BookingService.create({
				...input,
				source: BookingSource.SYSTEM,
			});
		}),

	createByAgent: organizationProcedure
		.input(createBookingInputSchema)
		.mutation(async ({ input, ctx }) => {
			return await BookingService.create({
				...input,
				source: BookingSource.AGENT,
				organizationId: ctx.organization.id,
			});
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
					tripId: z.string().optional(),
					source: z.enum(BookingSource).optional(),
					createdAtFrom: z.coerce.date().optional(),
					createdAtTo: z.coerce.date().optional(),
				})
				.optional(),
		)
		.query(async ({ input, ctx }) => {
			return await BookingService.listByOrganization(ctx.organization.id, {
				status: input?.status,
				tripId: input?.tripId,
				source: input?.source,
				createdAtFrom: input?.createdAtFrom,
				createdAtTo: input?.createdAtTo,
			});
		}),

	listByOrganizationPage: organizationProcedure
		.input(
			z
				.object({
					status: z.enum(BookingStatus).optional(),
					tripId: z.string().optional(),
					source: z.enum(BookingSource).optional(),
					createdAtFrom: z.coerce.date().optional(),
					createdAtTo: z.coerce.date().optional(),
					cursor: z.string().nullish(),
				})
				.optional(),
		)
		.query(async ({ input, ctx }) => {
			return await BookingService.listByOrganizationPage(ctx.organization.id, {
				status: input?.status,
				tripId: input?.tripId,
				source: input?.source,
				createdAtFrom: input?.createdAtFrom,
				createdAtTo: input?.createdAtTo,
				cursor: input?.cursor,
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
