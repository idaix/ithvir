/*
  Warnings:

  - A unique constraint covering the columns `[programId,order]` on the table `trip_itinerary` will be added. If there are existing duplicate values, this will fail.
  - Added the required column `order` to the `trip_itinerary` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "trip_itinerary" ADD COLUMN     "order" INTEGER NOT NULL;

-- CreateIndex
CREATE UNIQUE INDEX "trip_itinerary_programId_order_key" ON "trip_itinerary"("programId", "order");
