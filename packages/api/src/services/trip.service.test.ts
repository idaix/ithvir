import { describe, it, expect, vi, beforeEach } from "vitest";
import { TRPCError } from "@trpc/server";

import "../test/prisma-mock";
import { prismaMock } from "../test/prisma-mock";

// Mock helpers so service tests don't re-test helper internals
vi.mock("../lib/trip.helpers", () => ({
  assertTripOwner: vi.fn().mockResolvedValue(undefined),
  calculateNextOrder: vi.fn().mockResolvedValue(0),
  findOrCreateLocation: vi.fn().mockResolvedValue({ id: "loc-1" }),
  generateSlug: vi.fn().mockReturnValue("my-trip-123"),
  groupItineraries: vi.fn().mockImplementation((items) => ({
    MEETING_POINT: [],
    DROP_OFF_POINT: [],
    DESTINATION: items,
  })),
}));

vi.mock("@ithvir/storage", () => ({
  generateUploadUrl: vi.fn().mockResolvedValue("https://signed.example/upload"),
  getStorageEnv: vi.fn().mockReturnValue({
    GARAGE_S3_PUBLIC_URL: "https://cdn.example",
    GARAGE_S3_ENDPOINT: "https://s3.example",
    GARAGE_S3_BUCKET: "bucket",
  }),
}));

import {
  assertTripOwner,
  calculateNextOrder,
  findOrCreateLocation,
} from "../lib/trip.helpers";
import { generateUploadUrl } from "@ithvir/storage";

import { TripService } from "./trip.service";

// ─── Shared fixtures ──────────────────────────────────────────────────────────

const ORG_ID = "org-1";
const TRIP_ID = "trip-1";

const mockTrip = {
  id: TRIP_ID,
  title: "My Trip",
  slug: "my-trip-123",
  description: "",
  status: "DRAFT",
  organizationId: ORG_ID,
  createdAt: new Date(),
  updatedAt: new Date(),
  itineraries: [],
  prices: [],
  medias: [],
  organization: { id: ORG_ID, name: "Acme" },
};

// ─── getAll ───────────────────────────────────────────────────────────────────

beforeEach(() => {
  vi.clearAllMocks(); // clears call counts, keeps mock implementations
});

describe("TripService.getAll", () => {
  it("returns all trips ordered by createdAt asc", async () => {
    prismaMock.trip.findMany.mockResolvedValue([mockTrip] as any);

    const result = await TripService.getAll();

    expect(prismaMock.trip.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ orderBy: { createdAt: "asc" } }),
    );
    expect(result).toHaveLength(1);
  });
});

// ─── getByOrganization ────────────────────────────────────────────────────────

describe("TripService.getByOrganization", () => {
  it("filters trips by organizationId", async () => {
    prismaMock.trip.findMany.mockResolvedValue([mockTrip] as any);

    await TripService.getByOrganization(ORG_ID);

    expect(prismaMock.trip.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({ organizationId: ORG_ID }),
      }),
    );
  });

  it("calls groupItineraries on each trip's itineraries", async () => {
    prismaMock.trip.findMany.mockResolvedValue([mockTrip] as any);

    const result = await TripService.getByOrganization(ORG_ID);

    // groupItineraries is mocked — we just verify the shape was transformed
    expect(result[0]?.locations).toBeDefined();
  });
});

// ─── getByTripId ──────────────────────────────────────────────────────────────────

describe("TripService.getByTripId", () => {
  it("returns null when the trip does not exist", async () => {
    prismaMock.trip.findUnique.mockResolvedValue(null);

    const result = await TripService.getByTripId("trip-missing");
    expect(result).toBeNull();
  });

  it("returns the trip with grouped itineraries when found", async () => {
    prismaMock.trip.findUnique.mockResolvedValue(mockTrip as any);

    const result = await TripService.getByTripId(TRIP_ID);
    expect(result).not.toBeNull();
    expect(result?.id).toBe(TRIP_ID);
  });
});

// ─── createByTitle ────────────────────────────────────────────────────────────

describe("TripService.createByTitle", () => {
  it("creates a trip with DRAFT status and generated slug", async () => {
    prismaMock.trip.create.mockResolvedValue(mockTrip as any);

    const result = await TripService.createByTitle("My Trip", ORG_ID);

    expect(prismaMock.trip.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          status: "DRAFT",
          organizationId: ORG_ID,
          slug: "my-trip-123", // value returned by mocked generateSlug
        }),
      }),
    );
    expect(result.id).toBe(TRIP_ID);
  });

  it("throws CONFLICT on Prisma unique constraint violation (P2002)", async () => {
    prismaMock.trip.create.mockRejectedValue({ code: "P2002" });

    await expect(
      TripService.createByTitle("Duplicate", ORG_ID),
    ).rejects.toMatchObject({
      code: "CONFLICT",
    });
  });

  it("throws INTERNAL_SERVER_ERROR on unexpected DB errors", async () => {
    prismaMock.trip.create.mockRejectedValue(new Error("connection lost"));

    await expect(
      TripService.createByTitle("My Trip", ORG_ID),
    ).rejects.toMatchObject({
      code: "INTERNAL_SERVER_ERROR",
    });
  });
});

// ─── update ───────────────────────────────────────────────────────────────────

describe("TripService.update", () => {
  it("calls assertTripOwner before updating", async () => {
    prismaMock.trip.update.mockResolvedValue(mockTrip as any);

    await TripService.update({ id: TRIP_ID, title: "New Title" }, ORG_ID);

    expect(assertTripOwner).toHaveBeenCalledWith(TRIP_ID, ORG_ID);
  });

  it("passes only the changed fields to prisma update", async () => {
    prismaMock.trip.update.mockResolvedValue(mockTrip as any);

    await TripService.update({ id: TRIP_ID, title: "New Title" }, ORG_ID);

    expect(prismaMock.trip.update).toHaveBeenCalledWith({
      where: { id: TRIP_ID },
      data: { title: "New Title" },
    });
  });

  it("throws FORBIDDEN when assertTripOwner rejects", async () => {
    vi.mocked(assertTripOwner).mockRejectedValueOnce(
      new TRPCError({ code: "FORBIDDEN", message: "Unauthorized" }),
    );

    await expect(
      TripService.update({ id: TRIP_ID }, ORG_ID),
    ).rejects.toMatchObject({ code: "FORBIDDEN" });
  });
});

// ─── upsertItinerary ──────────────────────────────────────────────────────────

describe("TripService.upsertItinerary", () => {
  const baseInput = {
    tripId: TRIP_ID,
    name: "Visit Colosseum",
    type: "DESTINATION" as const,
    time: new Date(),
    location: {
      city: "Rome",
      address: "Via Roma 1",
      longitude: 12.4964,
      latitude: 41.9028,
    },
  };

  const mockItinerary = {
    id: "itin-1",
    ...baseInput,
    order: 0,
    locationId: "loc-1",
    location: { id: "loc-1" },
  };

  it("calculates next order for new itineraries (no id provided)", async () => {
    prismaMock.tripLocation.upsert.mockResolvedValue(mockItinerary as any);

    await TripService.upsertItinerary(baseInput, ORG_ID);

    expect(calculateNextOrder).toHaveBeenCalledWith(TRIP_ID, "DESTINATION");
  });

  it("uses inputOrder for existing itineraries (id provided)", async () => {
    prismaMock.tripLocation.upsert.mockResolvedValue(mockItinerary as any);

    await TripService.upsertItinerary(
      { ...baseInput, id: "itin-1", order: 3 },
      ORG_ID,
    );

    expect(calculateNextOrder).not.toHaveBeenCalled();
    expect(prismaMock.tripLocation.upsert).toHaveBeenCalledWith(
      expect.objectContaining({
        update: expect.objectContaining({ order: 3 }),
      }),
    );
  });

  it("calls findOrCreateLocation with the location input", async () => {
    prismaMock.tripLocation.upsert.mockResolvedValue(mockItinerary as any);

    await TripService.upsertItinerary(baseInput, ORG_ID);

    expect(findOrCreateLocation).toHaveBeenCalledWith(baseInput.location);
  });
});

// ─── deleteItinerary ──────────────────────────────────────────────────────────

describe("TripService.deleteItinerary", () => {
  const mockItineraryRecord = {
    tripId: TRIP_ID,
    type: "DESTINATION" as const,
    order: 2,
  };

  it("throws NOT_FOUND when the itinerary does not exist", async () => {
    prismaMock.tripLocation.findUnique.mockResolvedValue(null);

    await expect(
      TripService.deleteItinerary("itin-missing", ORG_ID),
    ).rejects.toMatchObject({ code: "NOT_FOUND" });
  });

  it("shifts order of remaining itineraries downward after deletion", async () => {
    prismaMock.tripLocation.findUnique.mockResolvedValue(
      mockItineraryRecord as any,
    );
    prismaMock.tripLocation.delete.mockResolvedValue({
      ...mockItineraryRecord,
      id: "itin-1",
      location: {},
    } as any);
    prismaMock.tripLocation.updateMany.mockResolvedValue({ count: 1 } as any);

    await TripService.deleteItinerary("itin-1", ORG_ID);

    expect(prismaMock.tripLocation.updateMany).toHaveBeenCalledWith({
      where: {
        tripId: TRIP_ID,
        type: "DESTINATION",
        order: { gt: 2 },
      },
      data: { order: { decrement: 1 } },
    });
  });
});

// ─── upsertPrices ─────────────────────────────────────────────────────────────

describe("TripService.upsertPrices", () => {
  it("deletes existing prices then inserts new ones in a transaction", async () => {
    prismaMock.$transaction.mockImplementation(async (fn: any) =>
      fn(prismaMock),
    );

    await TripService.upsertPrices(
      {
        tripId: TRIP_ID,
        prices: [{ name: "Adult", price: 50, minAge: 18, maxAge: null }],
      },
      ORG_ID,
    );

    expect(prismaMock.tripPrice.deleteMany).toHaveBeenCalledWith({
      where: { tripId: TRIP_ID },
    });
    expect(prismaMock.tripPrice.createMany).toHaveBeenCalledWith({
      data: [{ tripId: TRIP_ID, name: "Adult", price: 50, minAge: 18, maxAge: null }],
    });
  });

  it("skips createMany when prices array is empty", async () => {
    prismaMock.$transaction.mockImplementation(async (fn: any) =>
      fn(prismaMock),
    );

    await TripService.upsertPrices({ tripId: TRIP_ID, prices: [] }, ORG_ID);

    expect(prismaMock.tripPrice.deleteMany).toHaveBeenCalled();
    expect(prismaMock.tripPrice.createMany).not.toHaveBeenCalled();
  });

  it("returns { success: true }", async () => {
    prismaMock.$transaction.mockImplementation(async (fn: any) =>
      fn(prismaMock),
    );

    const result = await TripService.upsertPrices(
      { tripId: TRIP_ID, prices: [] },
      ORG_ID,
    );

    expect(result).toEqual({ success: true });
  });
});

// ─── upsertMedias ─────────────────────────────────────────────────────────────

describe("TripService.upsertMedias", () => {
  it("deletes existing medias then inserts new ones in a transaction", async () => {
    prismaMock.$transaction.mockImplementation(async (fn: any) =>
      fn(prismaMock),
    );

    await TripService.upsertMedias(
      {
        tripId: TRIP_ID,
        medias: [
          {
            url: "https://example.com/img.jpg",
            type: "IMAGE" as any,
            order: 0,
          },
        ],
      },
      ORG_ID,
    );

    expect(prismaMock.tripMedia.deleteMany).toHaveBeenCalledWith({
      where: { tripId: TRIP_ID },
    });
    expect(prismaMock.tripMedia.createMany).toHaveBeenCalledOnce();
  });

  it("sets alt to null when not provided", async () => {
    prismaMock.$transaction.mockImplementation(async (fn: any) =>
      fn(prismaMock),
    );

    await TripService.upsertMedias(
      {
        tripId: TRIP_ID,
        medias: [
          {
            url: "https://example.com/img.jpg",
            type: "IMAGE" as any,
            order: 0,
          },
        ],
      },
      ORG_ID,
    );

    expect(prismaMock.tripMedia.createMany).toHaveBeenCalledWith({
      data: [expect.objectContaining({ alt: null })],
    });
  });
});

// ─── Ownership guard regression (assertTripOwner must be awaited) ─────────────

describe("ownership guard is awaited (cross-org protection)", () => {
  const forbidden = new TRPCError({
    code: "FORBIDDEN",
    message: "You are not authorized to modify this trip",
  });

  beforeEach(() => {
    vi.mocked(assertTripOwner).mockRejectedValue(forbidden);
  });

  it("deleteItinerary rejects and does NOT delete when ownership fails", async () => {
    prismaMock.tripLocation.findUnique.mockResolvedValue({
      tripId: TRIP_ID,
      type: "DESTINATION",
      order: 0,
    } as any);

    await expect(
      TripService.deleteItinerary("itin-1", ORG_ID),
    ).rejects.toMatchObject({ code: "FORBIDDEN" });

    expect(prismaMock.tripLocation.delete).not.toHaveBeenCalled();
    expect(prismaMock.tripLocation.updateMany).not.toHaveBeenCalled();
  });

  it("upsertPrices rejects and does NOT touch prices when ownership fails", async () => {
    await expect(
      TripService.upsertPrices(
        { tripId: TRIP_ID, prices: [{ name: "Adult", price: 10 }] },
        ORG_ID,
      ),
    ).rejects.toMatchObject({ code: "FORBIDDEN" });

    expect(prismaMock.$transaction).not.toHaveBeenCalled();
    expect(prismaMock.tripPrice.deleteMany).not.toHaveBeenCalled();
    expect(prismaMock.tripPrice.createMany).not.toHaveBeenCalled();
  });

  it("createMediaPresignedUrl rejects and does NOT sign uploads when ownership fails", async () => {
    await expect(
      TripService.createMediaPresignedUrl(TRIP_ID, "a.png", "image/png", ORG_ID),
    ).rejects.toMatchObject({ code: "FORBIDDEN" });

    expect(generateUploadUrl).not.toHaveBeenCalled();
  });
});
