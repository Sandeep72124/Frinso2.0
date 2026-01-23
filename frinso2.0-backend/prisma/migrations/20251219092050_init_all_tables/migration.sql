/*
  Warnings:

  - You are about to drop the column `domain` on the `Organization` table. All the data in the column will be lost.
  - Added the required column `contactNumber` to the `Organization` table without a default value. This is not possible if the table is not empty.
  - Added the required column `domainName` to the `Organization` table without a default value. This is not possible if the table is not empty.
  - Added the required column `domainType` to the `Organization` table without a default value. This is not possible if the table is not empty.
  - Added the required column `email` to the `Organization` table without a default value. This is not possible if the table is not empty.

*/
-- DropForeignKey
ALTER TABLE "Device" DROP CONSTRAINT "Device_organizationId_fkey";

-- AlterTable
ALTER TABLE "Organization" DROP COLUMN "domain",
ADD COLUMN     "appLogo" TEXT,
ADD COLUMN     "bgImage" TEXT,
ADD COLUMN     "contactNumber" TEXT NOT NULL,
ADD COLUMN     "domainName" TEXT NOT NULL,
ADD COLUMN     "domainType" TEXT NOT NULL,
ADD COLUMN     "email" TEXT NOT NULL,
ADD COLUMN     "favicon" TEXT;

-- CreateTable
CREATE TABLE "Template" (
    "id" SERIAL NOT NULL,
    "name" TEXT NOT NULL,

    CONSTRAINT "Template_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "OrganizationTemplate" (
    "organizationId" INTEGER NOT NULL,
    "templateId" INTEGER NOT NULL,

    CONSTRAINT "OrganizationTemplate_pkey" PRIMARY KEY ("organizationId","templateId")
);

-- AddForeignKey
ALTER TABLE "OrganizationTemplate" ADD CONSTRAINT "OrganizationTemplate_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OrganizationTemplate" ADD CONSTRAINT "OrganizationTemplate_templateId_fkey" FOREIGN KEY ("templateId") REFERENCES "Template"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Device" ADD CONSTRAINT "Device_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;
