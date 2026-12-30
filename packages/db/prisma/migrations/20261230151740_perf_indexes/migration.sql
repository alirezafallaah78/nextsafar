-- CreateIndex
CREATE INDEX "Tour_status_idx" ON "Tour"("status");

-- CreateIndex
CREATE INDEX "Tour_createdAt_idx" ON "Tour"("createdAt");

-- CreateIndex
CREATE INDEX "Tour_destinationId_idx" ON "Tour"("destinationId");

-- CreateIndex
CREATE INDEX "Tour_categoryId_idx" ON "Tour"("categoryId");

-- CreateIndex
CREATE INDEX "Tour_status_createdAt_idx" ON "Tour"("status", "createdAt");

-- CreateIndex
CREATE INDEX "TourDate_tourId_status_startDate_idx" ON "TourDate"("tourId", "status", "startDate");

-- CreateIndex
CREATE INDEX "TourDate_status_startDate_idx" ON "TourDate"("status", "startDate");
