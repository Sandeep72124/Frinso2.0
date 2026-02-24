-- DropIndex
DROP INDEX "report_schedules_reportDay_reportTime_idx";

-- AlterTable
ALTER TABLE "report_schedules" ADD COLUMN     "organizationId" INTEGER,
ADD COLUMN     "reportType" TEXT NOT NULL DEFAULT 'General Report',
ADD COLUMN     "vendorId" INTEGER,
ALTER COLUMN "reportHeader" DROP NOT NULL,
ALTER COLUMN "reportHeader" SET DATA TYPE TEXT,
ALTER COLUMN "reportFormat" SET DATA TYPE TEXT,
ALTER COLUMN "reportDay" SET DATA TYPE TEXT,
ALTER COLUMN "reportTime" SET DATA TYPE TEXT,
ALTER COLUMN "email" SET DATA TYPE TEXT,
ALTER COLUMN "deviceIds" DROP NOT NULL;

-- CreateIndex
CREATE INDEX "report_schedules_organizationId_idx" ON "report_schedules"("organizationId");

-- CreateIndex
CREATE INDEX "report_schedules_vendorId_idx" ON "report_schedules"("vendorId");

-- AddForeignKey
ALTER TABLE "report_schedules" ADD CONSTRAINT "report_schedules_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "report_schedules" ADD CONSTRAINT "report_schedules_vendorId_fkey" FOREIGN KEY ("vendorId") REFERENCES "Vendor"("id") ON DELETE SET NULL ON UPDATE CASCADE;
