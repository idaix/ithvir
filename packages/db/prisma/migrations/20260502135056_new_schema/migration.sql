/*
  Warnings:

  - You are about to drop the column `name` on the `trip_itinerary` table. All the data in the column will be lost.
  - You are about to drop the column `order` on the `trip_itinerary` table. All the data in the column will be lost.
  - You are about to drop the column `tripId` on the `trip_itinerary` table. All the data in the column will be lost.
  - You are about to drop the column `type` on the `trip_itinerary` table. All the data in the column will be lost.
  - You are about to drop the column `description` on the `trip_program` table. All the data in the column will be lost.
  - You are about to drop the column `imageUrl` on the `trip_program` table. All the data in the column will be lost.
  - You are about to drop the column `itineraryId` on the `trip_program` table. All the data in the column will be lost.
  - You are about to drop the column `locationId` on the `trip_program` table. All the data in the column will be lost.
  - Added the required column `programId` to the `trip_itinerary` table without a default value. This is not possible if the table is not empty.

*/
-- DropForeignKey
ALTER TABLE "trip_itinerary" DROP CONSTRAINT "trip_itinerary_locationId_fkey";

-- DropForeignKey
ALTER TABLE "trip_itinerary" DROP CONSTRAINT "trip_itinerary_tripId_fkey";

-- DropForeignKey
ALTER TABLE "trip_program" DROP CONSTRAINT "trip_program_itineraryId_fkey";

-- DropForeignKey
ALTER TABLE "trip_program" DROP CONSTRAINT "trip_program_locationId_fkey";

-- DropIndex
DROP INDEX "trip_itinerary_tripId_type_order_key";

-- AlterTable
ALTER TABLE "location" ADD COLUMN     "country" TEXT,
ALTER COLUMN "city" DROP NOT NULL;

-- AlterTable
ALTER TABLE "trip_itinerary" DROP COLUMN "name",
DROP COLUMN "order",
DROP COLUMN "tripId",
DROP COLUMN "type",
ADD COLUMN     "programId" TEXT NOT NULL,
ADD COLUMN     "title" TEXT,
ALTER COLUMN "time" DROP NOT NULL;

-- AlterTable
ALTER TABLE "trip_program" DROP COLUMN "description",
DROP COLUMN "imageUrl",
DROP COLUMN "itineraryId",
DROP COLUMN "locationId";

-- CreateTable
CREATE TABLE "trip_location" (
    "id" TEXT NOT NULL,
    "tripId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "locationId" TEXT NOT NULL,
    "order" INTEGER NOT NULL,
    "type" "ItineraryType" NOT NULL,
    "time" TIMESTAMP(3),

    CONSTRAINT "trip_location_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "trip_location_tripId_type_order_key" ON "trip_location"("tripId", "type", "order");

-- AddForeignKey
ALTER TABLE "trip_location" ADD CONSTRAINT "trip_location_tripId_fkey" FOREIGN KEY ("tripId") REFERENCES "trip"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "trip_location" ADD CONSTRAINT "trip_location_locationId_fkey" FOREIGN KEY ("locationId") REFERENCES "location"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "trip_itinerary" ADD CONSTRAINT "trip_itinerary_locationId_fkey" FOREIGN KEY ("locationId") REFERENCES "trip_location"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "trip_itinerary" ADD CONSTRAINT "trip_itinerary_programId_fkey" FOREIGN KEY ("programId") REFERENCES "trip_program"("id") ON DELETE CASCADE ON UPDATE CASCADE;
