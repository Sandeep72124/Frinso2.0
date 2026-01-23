-- CreateTable
CREATE TABLE "report_schedules" (
    "id" SERIAL NOT NULL,
    "reportHeader" VARCHAR(255) NOT NULL,
    "reportFormat" VARCHAR(50) NOT NULL,
    "reportDay" VARCHAR(20) NOT NULL,
    "reportTime" VARCHAR(10) NOT NULL,
    "email" VARCHAR(255) NOT NULL,
    "deviceIds" TEXT NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "lastSent" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "report_schedules_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "report_schedules_reportDay_reportTime_idx" ON "report_schedules"("reportDay", "reportTime");

-- CreateIndex
CREATE INDEX "report_schedules_isActive_idx" ON "report_schedules"("isActive");
