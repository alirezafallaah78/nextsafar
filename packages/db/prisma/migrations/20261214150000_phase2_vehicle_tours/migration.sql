-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "CruiseSegmentKind" ADD VALUE 'TRAIN';
ALTER TYPE "CruiseSegmentKind" ADD VALUE 'TRANSFER';

-- AlterEnum
ALTER TYPE "TourKind" ADD VALUE 'TRAIN';

-- AlterTable
ALTER TABLE "Tour" DROP COLUMN "cruiseNights",
DROP COLUMN "shipName",
ADD COLUMN     "vehicleId" TEXT,
ADD COLUMN     "vehicleNights" INTEGER;

-- AlterTable
ALTER TABLE "TourCabinCategory" ADD COLUMN     "vehicleCabinTypeId" TEXT;

-- AlterTable
ALTER TABLE "TourDateHotelAdjustment" ADD COLUMN     "segmentId" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "TourDateHotelAdjustment_tourDateId_segmentId_currency_rateT_key" ON "TourDateHotelAdjustment"("tourDateId", "segmentId", "currency", "rateType");

-- AddForeignKey
ALTER TABLE "Tour" ADD CONSTRAINT "Tour_vehicleId_fkey" FOREIGN KEY ("vehicleId") REFERENCES "Vehicle"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TourDateHotelAdjustment" ADD CONSTRAINT "TourDateHotelAdjustment_segmentId_fkey" FOREIGN KEY ("segmentId") REFERENCES "TourCruiseSegment"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TourCabinCategory" ADD CONSTRAINT "TourCabinCategory_vehicleCabinTypeId_fkey" FOREIGN KEY ("vehicleCabinTypeId") REFERENCES "VehicleCabinType"("id") ON DELETE SET NULL ON UPDATE CASCADE;

