-- DropForeignKey
ALTER TABLE "DeviceProvision" DROP CONSTRAINT "DeviceProvision_userId_fkey";

-- DropForeignKey
ALTER TABLE "DeviceProvision" DROP CONSTRAINT "DeviceProvision_vendorId_fkey";

-- AlterTable
ALTER TABLE "AppUser" ADD COLUMN     "templateId" INTEGER;

-- AlterTable
ALTER TABLE "DeviceProvision" ALTER COLUMN "organizationId" DROP NOT NULL,
ALTER COLUMN "vendorId" DROP NOT NULL,
ALTER COLUMN "userId" DROP NOT NULL;

-- AddForeignKey
ALTER TABLE "DeviceProvision" ADD CONSTRAINT "DeviceProvision_vendorId_fkey" FOREIGN KEY ("vendorId") REFERENCES "Vendor"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DeviceProvision" ADD CONSTRAINT "DeviceProvision_userId_fkey" FOREIGN KEY ("userId") REFERENCES "AppUser"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AppUser" ADD CONSTRAINT "AppUser_templateId_fkey" FOREIGN KEY ("templateId") REFERENCES "Template"("id") ON DELETE SET NULL ON UPDATE CASCADE;
