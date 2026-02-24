/*
  Warnings:

  - Added the required column `createdById` to the `ConsumptionAlert` table without a default value. This is not possible if the table is not empty.
  - Added the required column `createdByRole` to the `DailyKLDAlert` table without a default value. This is not possible if the table is not empty.
  - Added the required column `createdByUserId` to the `DailyKLDAlert` table without a default value. This is not possible if the table is not empty.
  - Added the required column `createdByRole` to the `RealTimeAlert` table without a default value. This is not possible if the table is not empty.
  - Added the required column `createdByUserId` to the `RealTimeAlert` table without a default value. This is not possible if the table is not empty.
  - Added the required column `solutionId` to the `Template` table without a default value. This is not possible if the table is not empty.

*/
-- DropIndex
DROP INDEX "ConsumptionAlert_alertStatus_idx";

-- DropIndex
DROP INDEX "ConsumptionAlert_periodicity_idx";

-- AlterTable
ALTER TABLE "ConsumptionAlert" ADD COLUMN     "createdById" INTEGER NOT NULL,
ADD COLUMN     "organizationId" INTEGER,
ADD COLUMN     "vendorId" INTEGER;

-- AlterTable
ALTER TABLE "DailyKLDAlert" ADD COLUMN     "createdByRole" TEXT NOT NULL,
ADD COLUMN     "createdByUserId" INTEGER NOT NULL,
ADD COLUMN     "organizationId" INTEGER,
ADD COLUMN     "vendorId" INTEGER;

-- AlterTable
ALTER TABLE "RealTimeAlert" ADD COLUMN     "createdByRole" TEXT NOT NULL,
ADD COLUMN     "createdByUserId" INTEGER NOT NULL,
ADD COLUMN     "organizationId" INTEGER,
ADD COLUMN     "vendorId" INTEGER;

-- AlterTable
ALTER TABLE "Template" ADD COLUMN     "solutionId" INTEGER NOT NULL;

-- CreateTable
CREATE TABLE "Solution" (
    "id" SERIAL NOT NULL,
    "key" TEXT NOT NULL,
    "name" TEXT NOT NULL,

    CONSTRAINT "Solution_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SolutionParameter" (
    "id" SERIAL NOT NULL,
    "solutionId" INTEGER NOT NULL,
    "name" TEXT NOT NULL,
    "unit" TEXT NOT NULL,
    "dataType" TEXT NOT NULL,
    "rawSource" TEXT NOT NULL,
    "scaling" DOUBLE PRECISION NOT NULL,

    CONSTRAINT "SolutionParameter_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Solution_key_key" ON "Solution"("key");

-- CreateIndex
CREATE INDEX "ConsumptionAlert_createdById_idx" ON "ConsumptionAlert"("createdById");

-- CreateIndex
CREATE INDEX "ConsumptionAlert_organizationId_idx" ON "ConsumptionAlert"("organizationId");

-- CreateIndex
CREATE INDEX "ConsumptionAlert_vendorId_idx" ON "ConsumptionAlert"("vendorId");

-- CreateIndex
CREATE INDEX "DailyKLDAlert_createdByUserId_idx" ON "DailyKLDAlert"("createdByUserId");

-- CreateIndex
CREATE INDEX "DailyKLDAlert_organizationId_idx" ON "DailyKLDAlert"("organizationId");

-- CreateIndex
CREATE INDEX "DailyKLDAlert_vendorId_idx" ON "DailyKLDAlert"("vendorId");

-- CreateIndex
CREATE INDEX "RealTimeAlert_createdByUserId_idx" ON "RealTimeAlert"("createdByUserId");

-- CreateIndex
CREATE INDEX "RealTimeAlert_organizationId_idx" ON "RealTimeAlert"("organizationId");

-- CreateIndex
CREATE INDEX "RealTimeAlert_vendorId_idx" ON "RealTimeAlert"("vendorId");

-- AddForeignKey
ALTER TABLE "SolutionParameter" ADD CONSTRAINT "SolutionParameter_solutionId_fkey" FOREIGN KEY ("solutionId") REFERENCES "Solution"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Template" ADD CONSTRAINT "Template_solutionId_fkey" FOREIGN KEY ("solutionId") REFERENCES "Solution"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
