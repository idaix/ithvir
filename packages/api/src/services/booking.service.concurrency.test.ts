import { describe, it, expect, beforeAll, afterAll } from "vitest";
import dotenv from "dotenv";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.resolve(__dirname, "../../../../apps/server/.env") });

import prisma, { BookingStatus, CalendarStatus, Prisma } from "@ithvir/db";
import { BookingService } from "./booking.service";

describe("BookingService Concurrency (Row Locking)", () => {
  const orgId = "concurrency-test-org";
  const tripId = "concurrency-test-trip";
  const calendarId = "concurrency-test-cal";
  const actorId = "concurrency-test-actor";

  beforeAll(async () => {
    // Clean up any existing leftover test data
    await cleanup();

    // Create seed data
    await prisma.organization.create({
      data: {
        id: orgId,
        name: "Concurrency Test Org",
        slug: "concurrency-test-org",
        createdAt: new Date(),
      },
    });

    await prisma.trip.create({
      data: {
        id: tripId,
        organizationId: orgId,
        title: "Concurrency Test Trip",
        description: "A trip for testing capacity locking",
        slug: "concurrency-test-trip",
        status: "PUBLISHED",
      },
    });

    await prisma.tripCalendar.create({
      data: {
        id: calendarId,
        tripId: tripId,
        startingDate: new Date(Date.now() + 24 * 60 * 60 * 1000 * 2), // 2 days in the future
        endingDate: new Date(Date.now() + 24 * 60 * 60 * 1000 * 5),
        places: 5, // Only 5 available spaces
        status: CalendarStatus.ACTIVE,
      },
    });
  });

  afterAll(async () => {
    await cleanup();
    await prisma.$disconnect();
  });

  async function cleanup() {
    // Delete bookings first because they refer to calendarId
    await prisma.bookingStatusEvent.deleteMany({
      where: { booking: { calendarId } },
    });
    await prisma.bookingParticipant.deleteMany({
      where: { booking: { calendarId } },
    });
    await prisma.bookingAddon.deleteMany({
      where: { booking: { calendarId } },
    });
    await prisma.booking.deleteMany({
      where: { calendarId },
    });
    await prisma.tripCalendar.deleteMany({
      where: { tripId },
    });
    await prisma.trip.deleteMany({
      where: { organizationId: orgId },
    });
    await prisma.organization.deleteMany({
      where: { id: orgId },
    });
  }

  it("handles 15 parallel confirm requests with capacity 5, size 2", async () => {
    // Create 15 pending bookings, each requesting 2 seats.
    const bookings = [];
    for (let i = 0; i < 15; i++) {
      const booking = await prisma.booking.create({
        data: {
          id: `concurrency-test-booking-${i}`,
          calendarId,
          fullName: `Guest ${i}`,
          phone: "+123456",
          email: `guest${i}@example.com`,
          status: BookingStatus.PENDING,
          totalParticipants: 2,
          totalAmount: new Prisma.Decimal(100),
          participants: {
            create: {
              label: "Adult",
              unitPrice: new Prisma.Decimal(50),
              quantity: 2,
              subtotal: new Prisma.Decimal(100),
            },
          },
        },
      });
      bookings.push(booking);
    }

    // Spawn 15 parallel requests trying to confirm
    const promises = bookings.map((b) =>
      BookingService.updateStatus({
        bookingId: b.id,
        toStatus: BookingStatus.CONFIRMED,
        actorId,
        reason: "Testing concurrency",
      })
    );

    const results = await Promise.allSettled(promises);

    const fulfilled = results.filter((r) => r.status === "fulfilled");
    const rejected = results.filter((r) => r.status === "rejected");

    // Exactly 2 requests must succeed because capacity is 5 and each booking is 2 seats:
    // 2 bookings = 4 seats (fits in 5)
    // 3 bookings = 6 seats (exceeds 5)
    expect(fulfilled.length).toBe(2);
    expect(rejected.length).toBe(13);

    // Verify all failed requests failed with a CONFLICT (overbooking) TRPCError
    for (const r of rejected) {
      const reason = (r as PromiseRejectedResult).reason;
      expect(reason.code).toBe("CONFLICT");
      expect(reason.message).toContain("Overbooking blocked");
    }

    // Check database to ensure exactly 2 bookings are actually CONFIRMED in database
    const dbConfirmedBookings = await prisma.booking.findMany({
      where: { calendarId, status: BookingStatus.CONFIRMED },
    });
    expect(dbConfirmedBookings.length).toBe(2);

    // Check that remaining 13 bookings are still PENDING
    const dbPendingBookings = await prisma.booking.findMany({
      where: { calendarId, status: BookingStatus.PENDING },
    });
    expect(dbPendingBookings.length).toBe(13);
  });
});
