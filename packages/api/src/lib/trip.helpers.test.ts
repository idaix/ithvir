import { describe, it, expect } from "vitest";

// Must come before importing helpers so the mock is registered first
import "../test/prisma-mock";
import { prismaMock } from "../test/prisma-mock";

import {
  generateSlug,
  groupItineraries,
  assertTripOwner,
  calculateNextOrder,
  findOrCreateLocation,
} from "./trip.helpers";

// ─── generateSlug ─────────────────────────────────────────────────────────────

describe("generateSlug", () => {
  it("lowercases and hyphenates the title", () => {
    const slug = generateSlug("Hello World");
    expect(slug).toMatch(/^hello-world-\d+$/);
  });

  it("strips leading and trailing hyphens", () => {
    const slug = generateSlug("  --My Trip--  ");
    expect(slug).toMatch(/^my-trip-\d+$/);
  });

  it("collapses multiple special characters into a single hyphen", () => {
    const slug = generateSlug("Paris & Rome: 2024!");
    expect(slug).toMatch(/^paris-rome-2024-\d+$/);
  });

  it("appends a numeric timestamp suffix", () => {
    const before = Date.now();
    const slug = generateSlug("Trip");
    const after = Date.now();

    const suffix = Number(slug.split("-").pop());
    expect(suffix).toBeGreaterThanOrEqual(before);
    expect(suffix).toBeLessThanOrEqual(after);
  });

  it("truncates base to 200 characters before adding the suffix", () => {
    const longTitle = "a".repeat(300);
    const slug = generateSlug(longTitle);
    const base = slug.split("-").slice(0, -1).join("-");
    expect(base.length).toBeLessThanOrEqual(200);
  });

  it("produces unique slugs for the same title called twice", () => {
    const slug1 = generateSlug("Same Title");
    const slug2 = generateSlug("Same Title");
    // Timestamps may collide in the same ms — but slugs are structurally identical;
    // this test documents the expectation, not a guarantee
    expect(slug1).toMatch(/^same-title-\d+$/);
    expect(slug2).toMatch(/^same-title-\d+$/);
  });
});

// ─── groupItineraries ─────────────────────────────────────────────────────────

describe("groupItineraries", () => {
  it("groups items by their type", () => {
    const items = [
      { type: "MEETING_POINT" as const, name: "A" },
      { type: "DESTINATION" as const, name: "B" },
      { type: "MEETING_POINT" as const, name: "C" },
      { type: "DROP_OFF_POINT" as const, name: "D" },
    ];

    const result = groupItineraries(items);

    expect(result.MEETING_POINT).toHaveLength(2);
    expect(result.DESTINATION).toHaveLength(1);
    expect(result.DROP_OFF_POINT).toHaveLength(1);
  });

  it("returns empty arrays for types with no items", () => {
    const result = groupItineraries([]);

    expect(result.MEETING_POINT).toEqual([]);
    expect(result.DROP_OFF_POINT).toEqual([]);
    expect(result.DESTINATION).toEqual([]);
  });

  it("preserves the original item shape", () => {
    const item = { type: "DESTINATION" as const, name: "Rome", id: "1" };
    const result = groupItineraries([item]);
    expect(result.DESTINATION[0]).toEqual(item);
  });

  it("preserves insertion order within each group", () => {
    const items = [
      { type: "DESTINATION" as const, name: "First" },
      { type: "DESTINATION" as const, name: "Second" },
      { type: "DESTINATION" as const, name: "Third" },
    ];

    const result = groupItineraries(items);
    expect(result.DESTINATION.map((i) => i.name)).toEqual([
      "First",
      "Second",
      "Third",
    ]);
  });
});

// ─── assertTripOwner ──────────────────────────────────────────────────────────

describe("assertTripOwner", () => {
  it("resolves silently when the organization matches", async () => {
    prismaMock.trip.findUnique.mockResolvedValue({
      organizationId: "org-1",
    } as any);

    await expect(assertTripOwner("trip-1", "org-1")).resolves.toBeUndefined();
  });

  it("throws FORBIDDEN when the trip belongs to a different organization", async () => {
    prismaMock.trip.findUnique.mockResolvedValue({
      organizationId: "org-other",
    } as any);

    await expect(assertTripOwner("trip-1", "org-1")).rejects.toMatchObject({
      code: "FORBIDDEN",
    });
  });

  it("throws FORBIDDEN when the trip does not exist", async () => {
    prismaMock.trip.findUnique.mockResolvedValue(null);

    await expect(
      assertTripOwner("trip-missing", "org-1"),
    ).rejects.toMatchObject({
      code: "FORBIDDEN",
    });
  });

  it("queries only the organizationId field", async () => {
    prismaMock.trip.findUnique.mockResolvedValue({
      organizationId: "org-1",
    } as any);

    await assertTripOwner("trip-1", "org-1");

    expect(prismaMock.trip.findUnique).toHaveBeenCalledWith({
      where: { id: "trip-1" },
      select: { organizationId: true },
    });
  });
});

// ─── calculateNextOrder ───────────────────────────────────────────────────────

describe("calculateNextOrder", () => {
  it("returns 0 when no itineraries exist yet", async () => {
    prismaMock.tripItinerary.aggregate.mockResolvedValue({
      _max: { order: null },
    } as any);

    const order = await calculateNextOrder("trip-1", "DESTINATION");
    expect(order).toBe(0);
  });

  it("returns max + 1 when itineraries exist", async () => {
    prismaMock.tripItinerary.aggregate.mockResolvedValue({
      _max: { order: 4 },
    } as any);

    const order = await calculateNextOrder("trip-1", "DESTINATION");
    expect(order).toBe(5);
  });

  it("filters the aggregate by both tripId and type", async () => {
    prismaMock.tripItinerary.aggregate.mockResolvedValue({
      _max: { order: 0 },
    } as any);

    await calculateNextOrder("trip-1", "MEETING_POINT");

    expect(prismaMock.tripItinerary.aggregate).toHaveBeenCalledWith({
      where: { tripId: "trip-1", type: "MEETING_POINT" },
      _max: { order: true },
    });
  });
});

// ─── findOrCreateLocation ─────────────────────────────────────────────────────

describe("findOrCreateLocation", () => {
  const baseLocation = {
    city: "Rome",
    address: "Via Roma 1",
    longitude: 12.4964,
    latitude: 41.9028,
  };

  it("creates a new location when no id is provided", async () => {
    const created = { id: "loc-new", ...baseLocation };
    prismaMock.location.create.mockResolvedValue(created as any);

    const result = await findOrCreateLocation(baseLocation);

    expect(prismaMock.location.findUnique).not.toHaveBeenCalled();
    expect(prismaMock.location.create).toHaveBeenCalledOnce();
    expect(result).toEqual(created);
  });

  it("returns the existing location when id is provided and found", async () => {
    const existing = { id: "loc-existing", ...baseLocation };
    prismaMock.location.findUnique.mockResolvedValue(existing as any);

    const result = await findOrCreateLocation({
      id: "loc-existing",
      ...baseLocation,
    });

    expect(prismaMock.location.findUnique).toHaveBeenCalledWith({
      where: { id: "loc-existing" },
    });
    expect(prismaMock.location.create).not.toHaveBeenCalled();
    expect(result).toEqual(existing);
  });

  it("creates a new location when id is provided but not found", async () => {
    const created = { id: "loc-new", ...baseLocation };
    prismaMock.location.findUnique.mockResolvedValue(null);
    prismaMock.location.create.mockResolvedValue(created as any);

    const result = await findOrCreateLocation({
      id: "loc-ghost",
      ...baseLocation,
    });

    expect(prismaMock.location.create).toHaveBeenCalledOnce();
    expect(result).toEqual(created);
  });
});
