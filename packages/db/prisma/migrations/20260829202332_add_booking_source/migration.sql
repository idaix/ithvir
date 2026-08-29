-- CreateEnum
CREATE TYPE "BookingSource" AS ENUM ('SYSTEM', 'AGENT');

-- AlterTable
ALTER TABLE "booking" ADD COLUMN "source" "BookingSource" NOT NULL DEFAULT 'SYSTEM';
