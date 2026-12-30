-- CreateEnum
CREATE TYPE "VehicleKind" AS ENUM ('SHIP', 'TRAIN');
CREATE TYPE "VehicleCabinCategory" AS ENUM ('INSIDE','OCEANVIEW','BALCONY','SUITE','COMPARTMENT_2','COMPARTMENT_4','COMPARTMENT_6','SALON','VIP','SLEEPER_SUITE','OTHER');

-- CreateTable
CREATE TABLE "Vehicle" (
    "id" TEXT NOT NULL,
    "kind" "VehicleKind" NOT NULL,
    "name" TEXT NOT NULL,
    "nameEn" TEXT,
    "slug" TEXT NOT NULL,
    "operator" TEXT,
    "stars" INTEGER,
    "capacity" INTEGER,
    "featuredImage" TEXT,
    "galleryImages" JSONB,
    "shortDescription" TEXT,
    "fullDescription" TEXT,
    "amenities" JSONB,
    "specs" JSONB,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "Vehicle_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "VehicleCabinType" (
    "id" TEXT NOT NULL,
    "vehicleId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "code" TEXT,
    "category" "VehicleCabinCategory" NOT NULL DEFAULT 'OTHER',
    "maxOccupancy" INTEGER,
    "description" TEXT,
    "images" JSONB,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "VehicleCabinType_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Vehicle_slug_key" ON "Vehicle"("slug");
CREATE INDEX "Vehicle_kind_isActive_idx" ON "Vehicle"("kind", "isActive");
CREATE INDEX "Vehicle_name_idx" ON "Vehicle"("name");
CREATE UNIQUE INDEX "VehicleCabinType_vehicleId_code_key" ON "VehicleCabinType"("vehicleId", "code");
CREATE INDEX "VehicleCabinType_vehicleId_idx" ON "VehicleCabinType"("vehicleId");

-- AddForeignKey
ALTER TABLE "VehicleCabinType" ADD CONSTRAINT "VehicleCabinType_vehicleId_fkey"
    FOREIGN KEY ("vehicleId") REFERENCES "Vehicle"("id") ON DELETE CASCADE ON UPDATE CASCADE;