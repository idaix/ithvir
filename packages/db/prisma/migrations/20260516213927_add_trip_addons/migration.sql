-- CreateTable
CREATE TABLE "trip_addon" (
    "id" TEXT NOT NULL,
    "tripId" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "price" DECIMAL(10,2) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "trip_addon_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "trip_addon" ADD CONSTRAINT "trip_addon_tripId_fkey" FOREIGN KEY ("tripId") REFERENCES "trip"("id") ON DELETE CASCADE ON UPDATE CASCADE;
