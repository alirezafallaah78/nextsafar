-- AlterTable
ALTER TABLE "Vehicle" ADD COLUMN     "contentVersion" INTEGER NOT NULL DEFAULT 1,
ADD COLUMN     "lastSyncedAt" TIMESTAMP(3),
ADD COLUMN     "source" TEXT,
ADD COLUMN     "syncStatus" TEXT,
ADD COLUMN     "wpPostId" INTEGER;

-- CreateIndex
CREATE UNIQUE INDEX "Vehicle_wpPostId_key" ON "Vehicle"("wpPostId");

