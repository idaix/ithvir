import { beforeEach, describe, expect, it, vi } from "vitest";

import "../test/prisma-mock";
import { prismaMock } from "../test/prisma-mock";
import { hashIp, isBotUserAgent, TripViewService } from "./trip-view.service";

const ORG_SLUG = "org-slug";
const TRIP_SLUG = "trip-slug";
const TRIP_ID = "trip-1";

const baseInput = {
	organizationSlug: ORG_SLUG,
	tripSlug: TRIP_SLUG,
	sessionId: "sess-1",
	referrer: "https://example.com",
	ip: "203.0.113.7",
	userAgent:
		"Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Safari/537.36",
};

beforeEach(() => {
	vi.clearAllMocks();
});

describe("hashIp", () => {
	it("produces a deterministic hex hash different from the raw ip", () => {
		const hashed = hashIp("203.0.113.7");
		expect(hashed).toMatch(/^[a-f0-9]{64}$/);
		expect(hashed).not.toContain("203.0.113.7");
		expect(hashIp("203.0.113.7")).toBe(hashed);
		expect(hashIp("203.0.113.8")).not.toBe(hashed);
	});
});

describe("isBotUserAgent", () => {
	it("flags known crawlers and rejects normal browsers", () => {
		expect(
			isBotUserAgent("Googlebot/2.1 (+http://www.google.com/bot.html)"),
		).toBe(true);
		expect(isBotUserAgent("curl/7.68.0")).toBe(true);
		expect(isBotUserAgent("facebookexternalhit/1.1")).toBe(true);
		expect(
			isBotUserAgent(
				"Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120 Safari/537.36",
			),
		).toBe(false);
	});

	it("treats empty user agents as non-bots", () => {
		expect(isBotUserAgent(undefined)).toBe(false);
		expect(isBotUserAgent(null)).toBe(false);
		expect(isBotUserAgent("")).toBe(false);
	});
});

// ─── TripViewService.record ───────────────────────────────────────────────────

describe("TripViewService.record", () => {
	it("records a view for a published trip with a hashed ip", async () => {
		prismaMock.trip.findFirst.mockResolvedValue({
			id: TRIP_ID,
			status: "PUBLISHED",
		} as any);
		prismaMock.tripView.create.mockResolvedValue({ id: "view-1" } as any);

		const result = await TripViewService.record(baseInput);

		expect(result).toEqual({ recorded: true });
		expect(prismaMock.trip.findFirst).toHaveBeenCalledWith(
			expect.objectContaining({
				where: {
					slug: TRIP_SLUG,
					organization: { slug: ORG_SLUG },
				},
			}),
		);
		expect(prismaMock.tripView.create).toHaveBeenCalledWith({
			data: expect.objectContaining({
				tripId: TRIP_ID,
				sessionId: "sess-1",
				ipHash: hashIp("203.0.113.7"),
				referrer: "https://example.com",
			}),
		});
	});

	it("rejects unpublished and missing trips without recording", async () => {
		prismaMock.trip.findFirst.mockResolvedValue(null);

		await expect(TripViewService.record(baseInput)).rejects.toMatchObject({
			code: "NOT_FOUND",
		});
		expect(prismaMock.tripView.create).not.toHaveBeenCalled();

		prismaMock.trip.findFirst.mockResolvedValue({
			id: TRIP_ID,
			status: "DRAFT",
		} as any);

		await expect(TripViewService.record(baseInput)).rejects.toMatchObject({
			code: "NOT_FOUND",
		});
		expect(prismaMock.tripView.create).not.toHaveBeenCalled();
	});

	it("skips recording when the user agent looks like a bot", async () => {
		prismaMock.trip.findFirst.mockResolvedValue({
			id: TRIP_ID,
			status: "PUBLISHED",
		} as any);

		const result = await TripViewService.record({
			...baseInput,
			userAgent: "Googlebot/2.1 (+http://www.google.com/bot.html)",
		});

		expect(result).toEqual({ recorded: false });
		expect(prismaMock.tripView.create).not.toHaveBeenCalled();
	});

	it("stores nulls for missing identity fields", async () => {
		prismaMock.trip.findFirst.mockResolvedValue({
			id: TRIP_ID,
			status: "PUBLISHED",
		} as any);

		await TripViewService.record({
			organizationSlug: ORG_SLUG,
			tripSlug: TRIP_SLUG,
		});

		expect(prismaMock.tripView.create).toHaveBeenCalledWith({
			data: expect.objectContaining({
				sessionId: null,
				ipHash: null,
				userAgent: null,
				referrer: null,
			}),
		});
	});
});
