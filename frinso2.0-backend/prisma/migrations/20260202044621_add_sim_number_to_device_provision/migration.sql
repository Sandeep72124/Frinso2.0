-- AlterTable
ALTER TABLE "DeviceProvision" ADD COLUMN     "simNumber" TEXT;

-- CreateIndex
CREATE INDEX "DeviceProvision_simNumber_idx" ON "DeviceProvision"("simNumber");
