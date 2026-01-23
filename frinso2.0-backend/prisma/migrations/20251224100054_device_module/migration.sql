-- CreateEnum
CREATE TYPE "DeviceStatus" AS ENUM ('ACTIVE', 'INACTIVE');

-- CreateTable
CREATE TABLE "TagGroup" (
    "id" SERIAL NOT NULL,
    "name" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "TagGroup_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DeviceProvision" (
    "id" SERIAL NOT NULL,
    "imeiNumber" TEXT NOT NULL,
    "deviceName" TEXT NOT NULL,
    "deviceAlias" TEXT NOT NULL,
    "latitude" TEXT,
    "longitude" TEXT,
    "status" "DeviceStatus" NOT NULL DEFAULT 'ACTIVE',
    "emoxStatus" TEXT NOT NULL DEFAULT 'Inactive',
    "organizationId" INTEGER NOT NULL,
    "vendorId" INTEGER NOT NULL,
    "userId" INTEGER NOT NULL,
    "templateId" INTEGER,
    "tagGroupId" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "DeviceProvision_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "TagGroup_name_key" ON "TagGroup"("name");

-- CreateIndex
CREATE UNIQUE INDEX "DeviceProvision_imeiNumber_key" ON "DeviceProvision"("imeiNumber");

-- CreateIndex
CREATE INDEX "DeviceProvision_organizationId_idx" ON "DeviceProvision"("organizationId");

-- CreateIndex
CREATE INDEX "DeviceProvision_vendorId_idx" ON "DeviceProvision"("vendorId");

-- CreateIndex
CREATE INDEX "DeviceProvision_userId_idx" ON "DeviceProvision"("userId");

-- CreateIndex
CREATE INDEX "DeviceProvision_imeiNumber_idx" ON "DeviceProvision"("imeiNumber");

-- AddForeignKey
ALTER TABLE "DeviceProvision" ADD CONSTRAINT "DeviceProvision_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DeviceProvision" ADD CONSTRAINT "DeviceProvision_vendorId_fkey" FOREIGN KEY ("vendorId") REFERENCES "Vendor"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DeviceProvision" ADD CONSTRAINT "DeviceProvision_userId_fkey" FOREIGN KEY ("userId") REFERENCES "AppUser"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DeviceProvision" ADD CONSTRAINT "DeviceProvision_templateId_fkey" FOREIGN KEY ("templateId") REFERENCES "Template"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DeviceProvision" ADD CONSTRAINT "DeviceProvision_tagGroupId_fkey" FOREIGN KEY ("tagGroupId") REFERENCES "TagGroup"("id") ON DELETE SET NULL ON UPDATE CASCADE;
