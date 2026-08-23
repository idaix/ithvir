import { beforeEach, describe, expect, it, vi } from "vitest";

import "../test/prisma-mock";
import { prismaMock } from "../test/prisma-mock";
import { OrganizationContactService } from "./organization-contact.service";

const ORG_ID = "org-1";
const OTHER_ORG_ID = "org-2";

function contact(overrides: Record<string, unknown> = {}) {
	return {
		id: "contact-1",
		organizationId: ORG_ID,
		type: "MOBILE",
		value: "+213555123456",
		order: 0,
		createdAt: new Date("2026-07-02T00:00:00.000Z"),
		updatedAt: new Date("2026-07-02T00:00:00.000Z"),
		...overrides,
	};
}

beforeEach(() => {
	vi.clearAllMocks();
	prismaMock.$transaction.mockImplementation(async (callback) =>
		callback(prismaMock),
	);
});

describe("OrganizationContactService.list", () => {
	it("returns contacts ordered by configured type order with generated labels", async () => {
		prismaMock.organizationContact.findMany.mockResolvedValue([
			contact({
				id: "whatsapp-1",
				type: "WHATSAPP",
				value: "+213555111111",
				order: 0,
			}),
			contact({ id: "mobile-2", order: 1, value: "+213555222222" }),
			contact({ id: "mobile-1", order: 0, value: "+213555123456" }),
		] as any);

		const result = await OrganizationContactService.list(ORG_ID);

		expect(prismaMock.organizationContact.findMany).toHaveBeenCalledWith({
			where: { organizationId: ORG_ID },
			orderBy: [{ type: "asc" }, { order: "asc" }],
		});
		expect(result.map((item) => item.displayLabel)).toEqual([
			"Mobile (Main)",
			"Mobile 2",
			"WhatsApp (Main)",
		]);
	});
});

describe("OrganizationContactService.create", () => {
	it("allows multiple mobile contacts and assigns the next label sequence", async () => {
		prismaMock.organizationContact.count
			.mockResolvedValueOnce(0)
			.mockResolvedValueOnce(1)
			.mockResolvedValueOnce(2);
		prismaMock.organizationContact.create.mockImplementation(
			(async ({ data }: any) =>
				contact({
					id: `mobile-${data.order}`,
					value: data.value,
					order: data.order,
					type: data.type,
				}) as any) as any,
		);

		const first = await OrganizationContactService.create(
			{ type: "MOBILE", value: "+213555111111" },
			ORG_ID,
		);
		const second = await OrganizationContactService.create(
			{ type: "MOBILE", value: "+213555222222" },
			ORG_ID,
		);
		const third = await OrganizationContactService.create(
			{ type: "MOBILE", value: "+213555333333" },
			ORG_ID,
		);

		expect([
			first.displayLabel,
			second.displayLabel,
			third.displayLabel,
		]).toEqual(["Mobile (Main)", "Mobile 2", "Mobile 3"]);
	});

	it("rejects a second contact for single-value types", async () => {
		prismaMock.organizationContact.count.mockResolvedValue(1);

		await expect(
			OrganizationContactService.create(
				{ type: "EMAIL", value: "hello@example.com" },
				ORG_ID,
			),
		).rejects.toMatchObject({ code: "CONFLICT" });
		expect(prismaMock.organizationContact.create).not.toHaveBeenCalled();
	});

	it("validates phone, email, and URL values", async () => {
		await expect(
			OrganizationContactService.create(
				{ type: "MOBILE", value: "0555" },
				ORG_ID,
			),
		).rejects.toMatchObject({ code: "BAD_REQUEST" });

		await expect(
			OrganizationContactService.create(
				{ type: "EMAIL", value: "not-an-email" },
				ORG_ID,
			),
		).rejects.toMatchObject({ code: "BAD_REQUEST" });

		await expect(
			OrganizationContactService.create(
				{ type: "WEBSITE", value: "ftp://example.com" },
				ORG_ID,
			),
		).rejects.toMatchObject({ code: "BAD_REQUEST" });
	});
});

describe("OrganizationContactService.update", () => {
	it("updates only the value for a contact owned by the organization", async () => {
		prismaMock.organizationContact.findUnique.mockResolvedValue(
			contact({ type: "EMAIL", value: "old@example.com" }) as any,
		);
		prismaMock.organizationContact.update.mockResolvedValue(
			contact({ type: "EMAIL", value: "hello@example.com" }) as any,
		);

		const result = await OrganizationContactService.update(
			{ id: "contact-1", value: "HELLO@EXAMPLE.COM" },
			ORG_ID,
		);

		expect(prismaMock.organizationContact.update).toHaveBeenCalledWith({
			where: { id: "contact-1" },
			data: { value: "hello@example.com" },
		});
		expect(result.displayLabel).toBe("Email (Main)");
	});

	it("rejects updates for contacts owned by another organization", async () => {
		prismaMock.organizationContact.findUnique.mockResolvedValue(
			contact({ organizationId: OTHER_ORG_ID }) as any,
		);

		await expect(
			OrganizationContactService.update(
				{ id: "contact-1", value: "+213555111111" },
				ORG_ID,
			),
		).rejects.toMatchObject({ code: "FORBIDDEN" });
		expect(prismaMock.organizationContact.update).not.toHaveBeenCalled();
	});
});

describe("OrganizationContactService.delete", () => {
	it("deletes a contact and shifts later contacts of the same type", async () => {
		prismaMock.organizationContact.findUnique.mockResolvedValue(
			contact({ id: "mobile-2", order: 1 }) as any,
		);
		prismaMock.organizationContact.delete.mockResolvedValue(
			contact({ id: "mobile-2", order: 1 }) as any,
		);
		prismaMock.organizationContact.updateMany.mockResolvedValue({ count: 1 });

		await OrganizationContactService.delete("mobile-2", ORG_ID);

		expect(prismaMock.organizationContact.delete).toHaveBeenCalledWith({
			where: { id: "mobile-2" },
		});
		expect(prismaMock.organizationContact.updateMany).toHaveBeenCalledWith({
			where: {
				organizationId: ORG_ID,
				type: "MOBILE",
				order: { gt: 1 },
			},
			data: { order: { decrement: 1 } },
		});
	});

	it("rejects deletes for contacts owned by another organization", async () => {
		prismaMock.organizationContact.findUnique.mockResolvedValue(
			contact({ organizationId: OTHER_ORG_ID }) as any,
		);

		await expect(
			OrganizationContactService.delete("contact-1", ORG_ID),
		).rejects.toMatchObject({ code: "FORBIDDEN" });
		expect(prismaMock.organizationContact.delete).not.toHaveBeenCalled();
	});
});
