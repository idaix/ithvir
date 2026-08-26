import prisma from "@ithvir/db";
import { initTRPC, TRPCError } from "@trpc/server";
import type { Context } from "./context";

export const t = initTRPC.context<Context>().create();

const isAuthed = t.middleware(({ ctx, next }) => {
  if (!ctx.session) {
    throw new TRPCError({
      code: "UNAUTHORIZED",
      message: "Authentication required",
      cause: "No session",
    });
  }

  return next({
    ctx: {
      ...ctx,
      session: ctx.session,
    },
  });
});

export const router = t.router;

export const publicProcedure = t.procedure;

export const protectedProcedure = t.procedure.use(isAuthed);

export const organizationProcedure = protectedProcedure.use(
  async ({ ctx, next }) => {
    const activeOrganizationId = ctx.session.session.activeOrganizationId;
    if (!activeOrganizationId) {
      throw new TRPCError({
        code: "FORBIDDEN",
        message: "No active organization",
      });
    }

    const member = await prisma.member.findFirst({
      where: {
        userId: ctx.session.user.id,
        organizationId: activeOrganizationId,
      },
      select: { role: true },
    });

    if (!member) {
      throw new TRPCError({
        code: "FORBIDDEN",
        message: "Not a member of this organization",
      });
    }

    return next({
      ctx: {
        organization: { id: activeOrganizationId, role: member.role },
      },
    });
  },
);

export const orgAdminProcedure = organizationProcedure.use(({ ctx, next }) => {
  const roles = ctx.organization.role
    .toLowerCase()
    .split(",")
    .map((role) => role.trim());

  if (!roles.includes("owner") && !roles.includes("admin")) {
    throw new TRPCError({ code: "FORBIDDEN", message: "Insufficient role" });
  }

  return next();
});

export const createCallerFactory = t.createCallerFactory; // ← add this
