/*
  Warnings:

  - A unique constraint covering the columns `[tourDateId,packageId,currency,rateType]` on the table `TourDateHotelAdjustment` will be added. If there are existing duplicate values, this will fail.

*/
-- CreateEnum
CREATE TYPE "TourKind" AS ENUM ('SINGLE', 'COMBINED', 'CRUISE');

-- AlterTable
ALTER TABLE "Tour" ADD COLUMN     "placeCount" INTEGER,
ADD COLUMN     "tourKind" "TourKind" NOT NULL DEFAULT 'SINGLE';

-- AlterTable
ALTER TABLE "TourDateHotelAdjustment" ADD COLUMN     "packageId" TEXT,
ALTER COLUMN "relationId" DROP NOT NULL;

-- CreateTable
CREATE TABLE "TourPlace" (
    "id" TEXT NOT NULL,
    "tourId" TEXT NOT NULL,
    "index" INTEGER NOT NULL,
    "destinationId" TEXT,
    "nights" INTEGER NOT NULL DEFAULT 2,
    "label" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "TourPlace_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TourHotelPackage" (
    "id" TEXT NOT NULL,
    "tourId" TEXT NOT NULL,
    "priority" INTEGER NOT NULL DEFAULT 0,
    "label" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "TourHotelPackage_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TourHotelPackagePrice" (
    "id" TEXT NOT NULL,
    "packageId" TEXT NOT NULL,
    "currency" "TourCurrency" NOT NULL,
    "doublePrice" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "singlePrice" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "extraBedPrice" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "childNoBedPrice" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "infantPrice" DOUBLE PRECISION NOT NULL DEFAULT 0,

    CONSTRAINT "TourHotelPackagePrice_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TourHotelPackageItem" (
    "id" TEXT NOT NULL,
    "packageId" TEXT NOT NULL,
    "placeId" TEXT NOT NULL,
    "hotelId" TEXT NOT NULL,

    CONSTRAINT "TourHotelPackageItem_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "TourPlace_tourId_idx" ON "TourPlace"("tourId");

-- CreateIndex
CREATE UNIQUE INDEX "TourPlace_tourId_index_key" ON "TourPlace"("tourId", "index");

-- CreateIndex
CREATE INDEX "TourHotelPackage_tourId_idx" ON "TourHotelPackage"("tourId");

-- CreateIndex
CREATE UNIQUE INDEX "TourHotelPackagePrice_packageId_currency_key" ON "TourHotelPackagePrice"("packageId", "currency");

-- CreateIndex
CREATE INDEX "TourHotelPackageItem_packageId_idx" ON "TourHotelPackageItem"("packageId");

-- CreateIndex
CREATE UNIQUE INDEX "TourHotelPackageItem_packageId_placeId_key" ON "TourHotelPackageItem"("packageId", "placeId");

-- CreateIndex
CREATE UNIQUE INDEX "TourDateHotelAdjustment_tourDateId_packageId_currency_rateT_key" ON "TourDateHotelAdjustment"("tourDateId", "packageId", "currency", "rateType");

-- AddForeignKey
ALTER TABLE "TourDateHotelAdjustment" ADD CONSTRAINT "TourDateHotelAdjustment_packageId_fkey" FOREIGN KEY ("packageId") REFERENCES "TourHotelPackage"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TourPlace" ADD CONSTRAINT "TourPlace_tourId_fkey" FOREIGN KEY ("tourId") REFERENCES "Tour"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TourPlace" ADD CONSTRAINT "TourPlace_destinationId_fkey" FOREIGN KEY ("destinationId") REFERENCES "TourDestination"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TourHotelPackage" ADD CONSTRAINT "TourHotelPackage_tourId_fkey" FOREIGN KEY ("tourId") REFERENCES "Tour"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TourHotelPackagePrice" ADD CONSTRAINT "TourHotelPackagePrice_packageId_fkey" FOREIGN KEY ("packageId") REFERENCES "TourHotelPackage"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TourHotelPackageItem" ADD CONSTRAINT "TourHotelPackageItem_packageId_fkey" FOREIGN KEY ("packageId") REFERENCES "TourHotelPackage"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TourHotelPackageItem" ADD CONSTRAINT "TourHotelPackageItem_placeId_fkey" FOREIGN KEY ("placeId") REFERENCES "TourPlace"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TourHotelPackageItem" ADD CONSTRAINT "TourHotelPackageItem_hotelId_fkey" FOREIGN KEY ("hotelId") REFERENCES "Hotel"("id") ON DELETE CASCADE ON UPDATE CASCADE;
