-- CreateEnum
CREATE TYPE "TourCurrency" AS ENUM ('IRR', 'USD', 'EUR', 'AED', 'TRY', 'GBP');

-- CreateEnum
CREATE TYPE "TourRateType" AS ENUM ('DOUBLE', 'SINGLE', 'EXTRA_BED', 'CHILD_NO_BED', 'INFANT');

-- CreateEnum
CREATE TYPE "DestKind" AS ENUM ('COUNTRY', 'CITY');

-- DropIndex
DROP INDEX "TourDestination_name_key";

-- AlterTable
ALTER TABLE "Tour" ADD COLUMN     "discounts" JSONB NOT NULL DEFAULT '{}',
ADD COLUMN     "primaryCurrency" "TourCurrency" NOT NULL DEFAULT 'IRR',
ADD COLUMN     "secondaryCurrency" "TourCurrency",
ADD COLUMN     "shortDescription" TEXT;

-- AlterTable
ALTER TABLE "TourDate" ADD COLUMN     "computedPrices" JSONB NOT NULL DEFAULT '{}';

-- AlterTable
ALTER TABLE "TourDestination" ADD COLUMN     "description" TEXT,
ADD COLUMN     "image" TEXT,
ADD COLUMN     "isActive" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "isDomestic" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "kind" "DestKind" NOT NULL DEFAULT 'COUNTRY',
ADD COLUMN     "parentId" TEXT,
ADD COLUMN     "sortOrder" INTEGER NOT NULL DEFAULT 0;

-- AlterTable
ALTER TABLE "TourHotelRelation" ADD COLUMN     "nights" INTEGER NOT NULL DEFAULT 0;

-- CreateTable
CREATE TABLE "TourHotelPrice" (
    "id" TEXT NOT NULL,
    "relationId" TEXT NOT NULL,
    "currency" "TourCurrency" NOT NULL,
    "doublePrice" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "singlePrice" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "extraBedPrice" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "childNoBedPrice" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "infantPrice" DOUBLE PRECISION NOT NULL DEFAULT 0,

    CONSTRAINT "TourHotelPrice_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TourDateHotelAdjustment" (
    "id" TEXT NOT NULL,
    "tourDateId" TEXT NOT NULL,
    "relationId" TEXT NOT NULL,
    "currency" "TourCurrency" NOT NULL,
    "rateType" "TourRateType" NOT NULL,
    "delta" DOUBLE PRECISION NOT NULL DEFAULT 0,

    CONSTRAINT "TourDateHotelAdjustment_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "TourHotelPrice_relationId_currency_key" ON "TourHotelPrice"("relationId", "currency");

-- CreateIndex
CREATE UNIQUE INDEX "TourDateHotelAdjustment_tourDateId_relationId_currency_rate_key" ON "TourDateHotelAdjustment"("tourDateId", "relationId", "currency", "rateType");

-- CreateIndex
CREATE INDEX "TourDestination_parentId_idx" ON "TourDestination"("parentId");

-- AddForeignKey
ALTER TABLE "TourDestination" ADD CONSTRAINT "TourDestination_parentId_fkey" FOREIGN KEY ("parentId") REFERENCES "TourDestination"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TourHotelPrice" ADD CONSTRAINT "TourHotelPrice_relationId_fkey" FOREIGN KEY ("relationId") REFERENCES "TourHotelRelation"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TourDateHotelAdjustment" ADD CONSTRAINT "TourDateHotelAdjustment_tourDateId_fkey" FOREIGN KEY ("tourDateId") REFERENCES "TourDate"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TourDateHotelAdjustment" ADD CONSTRAINT "TourDateHotelAdjustment_relationId_fkey" FOREIGN KEY ("relationId") REFERENCES "TourHotelRelation"("id") ON DELETE CASCADE ON UPDATE CASCADE;
