-- AlterTable
ALTER TABLE "DeviceData" ADD COLUMN     "co2" DOUBLE PRECISION,
ADD COLUMN     "gas" DOUBLE PRECISION,
ADD COLUMN     "light" DOUBLE PRECISION,
ADD COLUMN     "lpg" DOUBLE PRECISION,
ADD COLUMN     "methane" DOUBLE PRECISION,
ADD COLUMN     "sensor1" DOUBLE PRECISION,
ADD COLUMN     "sensor2" DOUBLE PRECISION,
ADD COLUMN     "sensor3" DOUBLE PRECISION,
ADD COLUMN     "sensor4" DOUBLE PRECISION,
ADD COLUMN     "sensor5" DOUBLE PRECISION,
ADD COLUMN     "sound" DOUBLE PRECISION,
ADD COLUMN     "turbidity" DOUBLE PRECISION;

-- CreateTable
CREATE TABLE "tags" (
    "id" SERIAL NOT NULL,
    "tagName" TEXT NOT NULL,
    "unit" TEXT NOT NULL,
    "scalingFactor" DOUBLE PRECISION NOT NULL,
    "sensorAlias" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "tags_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "tags_tagName_key" ON "tags"("tagName");

-- CreateIndex
CREATE INDEX "tags_tagName_idx" ON "tags"("tagName");
