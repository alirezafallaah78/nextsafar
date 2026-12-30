-- CreateEnum
CREATE TYPE "AiTripStatus" AS ENUM ('pending', 'processing', 'completed', 'failed', 'expired');

-- CreateTable
CREATE TABLE "AiTripPlan" (
    "id" SERIAL NOT NULL,
    "userId" TEXT,
    "sessionId" TEXT,
    "ipAddress" TEXT,
    "destination" TEXT NOT NULL,
    "country" TEXT,
    "days" INTEGER NOT NULL,
    "budgetLevel" TEXT NOT NULL,
    "interests" JSONB NOT NULL DEFAULT '[]',
    "travelers" INTEGER NOT NULL DEFAULT 2,
    "startDate" TEXT,
    "status" "AiTripStatus" NOT NULL DEFAULT 'pending',
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "tripTitle" TEXT,
    "tripSummary" TEXT,
    "daysPlan" JSONB NOT NULL DEFAULT '[]',
    "tips" JSONB NOT NULL DEFAULT '[]',
    "totalBudgetMin" DOUBLE PRECISION,
    "totalBudgetMax" DOUBLE PRECISION,
    "currency" TEXT NOT NULL DEFAULT 'USD',
    "recommendedHotel" JSONB,
    "modelUsed" TEXT,
    "tokensUsed" INTEGER NOT NULL DEFAULT 0,
    "generationTimeMs" INTEGER NOT NULL DEFAULT 0,
    "errorMessage" TEXT,
    "viewCount" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "lastViewedAt" TIMESTAMP(3),
    "expiresAt" TIMESTAMP(3),

    CONSTRAINT "AiTripPlan_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "AiTripPlan_status_createdAt_idx" ON "AiTripPlan"("status", "createdAt");

-- CreateIndex
CREATE INDEX "AiTripPlan_userId_createdAt_idx" ON "AiTripPlan"("userId", "createdAt");

-- CreateIndex
CREATE INDEX "AiTripPlan_sessionId_idx" ON "AiTripPlan"("sessionId");

-- CreateIndex
CREATE INDEX "AiTripPlan_destination_days_budgetLevel_status_idx" ON "AiTripPlan"("destination", "days", "budgetLevel", "status");
