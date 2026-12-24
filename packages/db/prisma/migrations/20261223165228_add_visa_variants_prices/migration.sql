-- CreateTable
CREATE TABLE "VisaVariant" (
    "id" TEXT NOT NULL,
    "visaTypeId" TEXT NOT NULL,
    "wpVariantId" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "duration" TEXT,
    "person" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "VisaVariant_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "VisaPrice" (
    "id" TEXT NOT NULL,
    "variantId" TEXT NOT NULL,
    "price" DOUBLE PRECISION NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'USD',
    "contentVersion" INTEGER NOT NULL DEFAULT 1,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "VisaPrice_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "VisaVariant_visaTypeId_idx" ON "VisaVariant"("visaTypeId");

-- CreateIndex
CREATE UNIQUE INDEX "VisaVariant_visaTypeId_wpVariantId_key" ON "VisaVariant"("visaTypeId", "wpVariantId");

-- CreateIndex
CREATE UNIQUE INDEX "VisaPrice_variantId_key" ON "VisaPrice"("variantId");

-- AddForeignKey
ALTER TABLE "VisaVariant" ADD CONSTRAINT "VisaVariant_visaTypeId_fkey" FOREIGN KEY ("visaTypeId") REFERENCES "VisaType"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "VisaPrice" ADD CONSTRAINT "VisaPrice_variantId_fkey" FOREIGN KEY ("variantId") REFERENCES "VisaVariant"("id") ON DELETE CASCADE ON UPDATE CASCADE;
