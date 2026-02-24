-- AlterTable
ALTER TABLE "report_schedules" ADD COLUMN     "createdById" INTEGER;

-- CreateIndex
CREATE INDEX "report_schedules_createdById_idx" ON "report_schedules"("createdById");

-- AddForeignKey
ALTER TABLE "report_schedules" ADD CONSTRAINT "report_schedules_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "AppUser"("id") ON DELETE SET NULL ON UPDATE CASCADE;
