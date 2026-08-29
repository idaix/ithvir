import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../services/booking.service", () => ({
	BookingService: {
		create: vi.fn(),
		getById: vi.fn(),
		listByOrganization: vi.fn(),
		listClients: vi.fn(),
		updateStatus: vi.fn(),
	},
}));

import "../test/prisma-mock";
import { BookingSource } from "@ithvir/db";
import { createCallerFactory } from "..";
import { BookingService } from "../services/booking.service";
import { prismaMock } from "../test/prisma-mock";
import { bookingRouter } from "./booking.router";

const ORG_ID = "org-1";

function makeCaller(organizationId: string | null = ORG_ID) {
	const createCaller = createCallerFactory(bookingRouter);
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

const validInput = {
	calendarId: "cal-1",
	fullName: "Alice Smith",
	phone: "+12345678",
	email: "alice@example.com",
	participants: [{ priceId: "p-adult", quantity: 2 }],
	addons: [{ addonId: "a-lunch", quantity: 1 }],
};

describe("bookingRouter.createByAgent", () => {
	it("throws FORBIDDEN when there is no active organization", async () => {
		await expect(noOrgCaller.createByAgent(validInput)).rejects.toMatchObject({
			code: "FORBIDDEN",
		});
		expect(BookingService.create).not.toHaveBeenCalled();
	});

	it("delegates to BookingService.create with AGENT source and the active organization", async () => {
		vi.mocked(BookingService.create).mockResolvedValue({ id: "book-1" } as any);

		await authedCaller.createByAgent(validInput);

		expect(BookingService.create).toHaveBeenCalledWith({
			...validInput,
			source: BookingSource.AGENT,
			organizationId: ORG_ID,
		});
	});
});

describe("bookingRouter.create", () => {
	it("delegates to BookingService.create with SYSTEM source", async () => {
		vi.mocked(BookingService.create).mockResolvedValue({ id: "book-1" } as any);

		await authedCaller.create(validInput);

		expect(BookingService.create).toHaveBeenCalledWith({
			...validInput,
			source: BookingSource.SYSTEM,
		});
	});
});
