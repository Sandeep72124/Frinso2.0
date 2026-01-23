-- AlterTable
ALTER TABLE "DeviceProvision" ALTER COLUMN "emoxStatus" SET DEFAULT 'Disconnected N/A';

-- CreateTable
CREATE TABLE "TemplateDashboard" (
    "id" SERIAL NOT NULL,
    "templateId" INTEGER NOT NULL,
    "dashboardUrl" TEXT NOT NULL,
    "username" TEXT NOT NULL,
    "password" TEXT NOT NULL,
    "description" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "TemplateDashboard_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "TemplateDashboard_templateId_key" ON "TemplateDashboard"("templateId");

-- CreateIndex
CREATE INDEX "TemplateDashboard_templateId_idx" ON "TemplateDashboard"("templateId");

-- AddForeignKey
ALTER TABLE "TemplateDashboard" ADD CONSTRAINT "TemplateDashboard_templateId_fkey" FOREIGN KEY ("templateId") REFERENCES "Template"("id") ON DELETE CASCADE ON UPDATE CASCADE;
