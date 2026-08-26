import { beforeEach, describe, expect, it } from "vitest";

import "./test/prisma-mock";
import {
	createCallerFactory,
	orgAdminProcedure,
	organizationProcedure,
	router,
} from "./index";
import { prismaMock } from "./test/prisma-mock";

const ORG_ID = "org-1";
const USER_ID = "user-1";

const testRouter = router({
	orgScoped: organizationProcedure.query(({ ctx }) => ctx.organization),
	adminOnly: orgAdminProcedure.query(({ ctx }) => ctx.organization),
});

const createCaller = createCallerFactory(testRouter);

function makeCaller(organizationId: string | null = ORG_ID) {
	return createCaller({
		session: {
			user: { id: USER_ID },
			session: { activeOrganizationId: organizationId },
		},
	} as any);
}

const memberRow = (role: string) => ({ role }) as any;

beforeEach(() => {
	prismaMock.member.findFirst.mockResolvedValue(memberRow("member"));
});

describe("organizationProcedure", () => {
	it("throws FORBIDDEN without an active organization and skips the DB lookup", async () => {
		const caller = makeCaller(null);

		await expect(caller.orgScoped()).rejects.toMatchObject({
			code: "FORBIDDEN",
			message: "No active organization",
		});
		expect(prismaMock.member.findFirst).not.toHaveBeenCalled();
	});

	it("checks membership live, scoped by both userId and organizationId", async () => {
		await makeCaller().orgScoped();

		expect(prismaMock.member.findFirst).toHaveBeenCalledWith({
			where: { userId: USER_ID, organizationId: ORG_ID },
			select: { role: true },
		});
	});

	it("throws FORBIDDEN when the membership row is gone (revoked or wrong org)", async () => {
		prismaMock.member.findFirst.mockResolvedValue(null);

		await expect(makeCaller().orgScoped()).rejects.toMatchObject({
			code: "FORBIDDEN",
			message: "Not a member of this organization",
		});
	});

	it("attaches the organization id and live role to the context", async () => {
		prismaMock.member.findFirst.mockResolvedValue(memberRow("member"));

		await expect(makeCaller().orgScoped()).resolves.toEqual({
			id: ORG_ID,
			role: "member",
		});
	});
});

describe("orgAdminProcedure", () => {
	it("blocks plain members", async () => {
		await expect(makeCaller().adminOnly()).rejects.toMatchObject({
			code: "FORBIDDEN",
			message: "Insufficient role",
		});
	});

	it("allows admins and owners regardless of casing or multi-role strings", async () => {
		for (const role of ["owner", "OWNER", "admin", "Admin", "member,admin"]) {
			prismaMock.member.findFirst.mockResolvedValue(memberRow(role));

			await expect(makeCaller().adminOnly()).resolves.toEqual({
				id: ORG_ID,
				role,
			});
		}
	});
});
