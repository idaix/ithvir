import { TRPCError } from "@trpc/server";
import z from "zod";
import prisma from "@ithvir/db";
import { CONTACT_TYPES } from "../constants/contacts";
import { organizationProcedure, publicProcedure, router } from "../index";
import { OrganizationContactService } from "../services/organization-contact.service";

export const organizationRouter = router({
  getPublicProfile: publicProcedure
    .input(z.object({ slug: z.string() }))
    .query(async ({ input }) => {
      const organization = await prisma.organization.findUnique({
        where: { slug: input.slug },
        select: {
          id: true,
          name: true,
          slug: true,
          logo: true,
          metadata: true,
        },
      });

      if (!organization) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Organization not found",
        });
      }

      const contacts = await OrganizationContactService.list(organization.id);

      return {
        ...organization,
        description: organization.metadata,
        contacts,
      };
    }),

  listContacts: organizationProcedure.query(async ({ ctx }) => {
    return OrganizationContactService.list(ctx.organization.id);
  }),

  createContact: organizationProcedure
    .input(
      z.object({
        type: z.enum(CONTACT_TYPES),
        value: z.string().min(1),
      }),
    )
    .mutation(async ({ input, ctx }) => {
      return OrganizationContactService.create(input, ctx.organization.id);
    }),

  updateContact: organizationProcedure
    .input(
      z.object({
        id: z.string(),
        value: z.string().min(1),
      }),
    )
    .mutation(async ({ input, ctx }) => {
      return OrganizationContactService.update(input, ctx.organization.id);
    }),

  deleteContact: organizationProcedure
    .input(z.object({ id: z.string() }))
    .mutation(async ({ input, ctx }) => {
      return OrganizationContactService.delete(input.id, ctx.organization.id);
    }),
});
