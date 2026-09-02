-- CreateTable
CREATE TABLE "trip_view" (
    "id" TEXT NOT NULL,
    "tripId" TEXT NOT NULL,
    "sessionId" TEXT,
    "ipHash" TEXT,
    "userAgent" TEXT,
    "referrer" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "trip_view_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "trip_view_tripId_createdAt_idx" ON "trip_view"("tripId", "createdAt");

-- CreateIndex
CREATE INDEX "trip_view_tripId_sessionId_idx" ON "trip_view"("tripId", "sessionId");

-- CreateIndex
CREATE INDEX "trip_view_tripId_ipHash_idx" ON "trip_view"("tripId", "ipHash");

-- AddForeignKey
ALTER TABLE "trip_view" ADD CONSTRAINT "trip_view_tripId_fkey" FOREIGN KEY ("tripId") REFERENCES "trip"("id") ON DELETE CASCADE ON UPDATE CASCADE;