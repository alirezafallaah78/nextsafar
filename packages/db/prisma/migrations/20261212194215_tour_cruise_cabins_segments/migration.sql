/*
  Warnings:

  - A unique constraint covering the columns `[tourDateId,cabinId,currency,rateType]` on the table `TourDateHotelAdjustment` will be added. If there are existing duplicate values, this will fail.

*/
-- CreateEnum
CREATE TYPE "CruiseSegmentKind" AS ENUM ('HOTEL', 'FLIGHT');

-- AlterTable
ALTER TABLE "Tour" ADD COLUMN     "cruiseNights" INTEGER,
ADD COLUMN     "shipName" TEXT;

-- AlterTable
ALTER TABLE "TourDateHotelAdjustment" ADD COLUMN     "cabinId" TEXT;

-- CreateTable
CREATE TABLE "TourCabinCategory" (
    "id" TEXT NOT NULL,
    "tourId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "code" TEXT,
    "priority" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "TourCabinCategory_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TourCabinPrice" (
    "id" TEXT NOT NULL,
    "cabinId" TEXT NOT NULL,
    "currency" "TourCurrency" NOT NULL,
    "doublePrice" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "singlePrice" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "extraBedPrice" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "childNoBedPrice" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "infantPrice" DOUBLE PRECISION NOT NULL DEFAULT 0,

    CONSTRAINT "TourCabinPrice_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TourCruiseSegment" (
    "id" TEXT NOT NULL,
    "tourId" TEXT NOT NULL,
    "kind" "CruiseSegmentKind" NOT NULL,
    "priority" INTEGER NOT NULL DEFAULT 0,
    "label" TEXT,
    "destinationId" TEXT,
    "hotelId" TEXT,
    "nights" INTEGER NOT NULL DEFAULT 0,
    "originText" TEXT,
    "destinationText" TEXT,
    "roundTrip" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "TourCruiseSegment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TourCruiseSegmentPrice" (
    "id" TEXT NOT NULL,
    "segmentId" TEXT NOT NULL,
    "currency" "TourCurrency" NOT NULL,
    "doublePrice" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "singlePrice" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "extraBedPrice" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "childNoBedPrice" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "infantPrice" DOUBLE PRECISION NOT NULL DEFAULT 0,

    CONSTRAINT "TourCruiseSegmentPrice_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "TourCabinCategory_tourId_idx" ON "TourCabinCategory"("tourId");

-- CreateIndex
CREATE UNIQUE INDEX "TourCabinPrice_cabinId_currency_key" ON "TourCabinPrice"("cabinId", "currency");

-- CreateIndex
CREATE INDEX "TourCruiseSegment_tourId_idx" ON "TourCruiseSegment"("tourId");

-- CreateIndex
CREATE UNIQUE INDEX "TourCruiseSegmentPrice_segmentId_currency_key" ON "TourCruiseSegmentPrice"("segmentId", "currency");

-- CreateIndex
CREATE UNIQUE INDEX "TourDateHotelAdjustment_tourDateId_cabinId_currency_rateTyp_key" ON "TourDateHotelAdjustment"("tourDateId", "cabinId", "currency", "rateType");

-- AddForeignKey
ALTER TABLE "TourDateHotelAdjustment" ADD CONSTRAINT "TourDateHotelAdjustment_cabinId_fkey" FOREIGN KEY ("cabinId") REFERENCES "TourCabinCategory"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TourCabinCategory" ADD CONSTRAINT "TourCabinCategory_tourId_fkey" FOREIGN KEY ("tourId") REFERENCES "Tour"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TourCabinPrice" ADD CONSTRAINT "TourCabinPrice_cabinId_fkey" FOREIGN KEY ("cabinId") REFERENCES "TourCabinCategory"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TourCruiseSegment" ADD CONSTRAINT "TourCruiseSegment_tourId_fkey" FOREIGN KEY ("tourId") REFERENCES "Tour"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TourCruiseSegment" ADD CONSTRAINT "TourCruiseSegment_destinationId_fkey" FOREIGN KEY ("destinationId") REFERENCES "TourDestination"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TourCruiseSegment" ADD CONSTRAINT "TourCruiseSegment_hotelId_fkey" FOREIGN KEY ("hotelId") REFERENCES "Hotel"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TourCruiseSegmentPrice" ADD CONSTRAINT "TourCruiseSegmentPrice_segmentId_fkey" FOREIGN KEY ("segmentId") REFERENCES "TourCruiseSegment"("id") ON DELETE CASCADE ON UPDATE CASCADE;
