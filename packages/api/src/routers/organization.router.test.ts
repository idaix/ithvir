import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../services/organization-contact.service", () => ({
	OrganizationContactService: {
		list: vi.fn(),
		create: vi.fn(),
		update: vi.fn(),
		delete: vi.fn(),
	},
}));

import "../test/prisma-mock";
import { createCallerFactory } from "..";
import { OrganizationContactService } from "../services/organization-contact.service";
import { prismaMock } from "../test/prisma-mock";
import { organizationRouter } from "./organization.router";

const ORG_ID = "org-1";

function makeCaller(organizationId: string | null = ORG_ID) {
	const createCaller = createCallerFactory(organizationRouter);
	return createCaller({
		session: {
			user: { id: "user-1" },
			session: {
				activeOrganizationId: organizationId,
				isMember: true,
			},
		},
	} as any);
}

const authedCaller = makeCaller(ORG_ID);
const noOrgCaller = makeCaller(null);

beforeEach(() => {
	vi.clearAllMocks();
	prismaMock.member.findFirst.mockResolvedValue({ role: "owner" } as any);
});

describe("organizationRouter.listContacts", () => {
	it("throws FORBIDDEN when there is no active organization", async () => {
		await expect(noOrgCaller.listContacts()).rejects.toMatchObject({
			code: "FORBIDDEN",
		});
		expect(OrganizationContactService.list).not.toHaveBeenCalled();
	});

	it("delegates to OrganizationContactService.list with the active organization", async () => {
		vi.mocked(OrganizationContactService.list).mockResolvedValue([]);

		await authedCaller.listContacts();

		expect(OrganizationContactService.list).toHaveBeenCalledWith(ORG_ID);
	});
});

describe("organizationRouter.createContact", () => {
	it("delegates creation with input and active organization", async () => {
		vi.mocked(OrganizationContactService.create).mockResolvedValue({} as any);

		await authedCaller.createContact({
			type: "MOBILE",
			value: "+213555123456",
		});

		expect(OrganizationContactService.create).toHaveBeenCalledWith(
			{ type: "MOBILE", value: "+213555123456" },
			ORG_ID,
		);
	});
});

describe("organizationRouter.updateContact", () => {
	it("delegates update with input and active organization", async () => {
		vi.mocked(OrganizationContactService.update).mockResolvedValue({} as any);

		await authedCaller.updateContact({
			id: "contact-1",
			value: "+213555123456",
		});

		expect(OrganizationContactService.update).toHaveBeenCalledWith(
			{ id: "contact-1", value: "+213555123456" },
			ORG_ID,
		);
	});
});

describe("organizationRouter.deleteContact", () => {
	it("delegates delete with id and active organization", async () => {
		vi.mocked(OrganizationContactService.delete).mockResolvedValue({} as any);

		await authedCaller.deleteContact({ id: "contact-1" });

		expect(OrganizationContactService.delete).toHaveBeenCalledWith(
			"contact-1",
			ORG_ID,
		);
	});
});
