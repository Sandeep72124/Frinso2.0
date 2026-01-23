/*
  Warnings:

  - You are about to drop the column `co2` on the `DeviceData` table. All the data in the column will be lost.
  - You are about to drop the column `current` on the `DeviceData` table. All the data in the column will be lost.
  - You are about to drop the column `flowRate` on the `DeviceData` table. All the data in the column will be lost.
  - You are about to drop the column `gas` on the `DeviceData` table. All the data in the column will be lost.
  - You are about to drop the column `humidity` on the `DeviceData` table. All the data in the column will be lost.
  - You are about to drop the column `kld` on the `DeviceData` table. All the data in the column will be lost.
  - You are about to drop the column `latitude` on the `DeviceData` table. All the data in the column will be lost.
  - You are about to drop the column `light` on the `DeviceData` table. All the data in the column will be lost.
  - You are about to drop the column `longitude` on the `DeviceData` table. All the data in the column will be lost.
  - You are about to drop the column `lpg` on the `DeviceData` table. All the data in the column will be lost.
  - You are about to drop the column `methane` on the `DeviceData` table. All the data in the column will be lost.
  - You are about to drop the column `pH` on the `DeviceData` table. All the data in the column will be lost.
  - You are about to drop the column `power` on the `DeviceData` table. All the data in the column will be lost.
  - You are about to drop the column `pressure` on the `DeviceData` table. All the data in the column will be lost.
  - You are about to drop the column `sensor1` on the `DeviceData` table. All the data in the column will be lost.
  - You are about to drop the column `sensor2` on the `DeviceData` table. All the data in the column will be lost.
  - You are about to drop the column `sensor3` on the `DeviceData` table. All the data in the column will be lost.
  - You are about to drop the column `sensor4` on the `DeviceData` table. All the data in the column will be lost.
  - You are about to drop the column `sensor5` on the `DeviceData` table. All the data in the column will be lost.
  - You are about to drop the column `sound` on the `DeviceData` table. All the data in the column will be lost.
  - You are about to drop the column `tds` on the `DeviceData` table. All the data in the column will be lost.
  - You are about to drop the column `temperature` on the `DeviceData` table. All the data in the column will be lost.
  - You are about to drop the column `totalVolume` on the `DeviceData` table. All the data in the column will be lost.
  - You are about to drop the column `turbidity` on the `DeviceData` table. All the data in the column will be lost.
  - You are about to drop the column `voltage` on the `DeviceData` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "DeviceData" DROP COLUMN "co2",
DROP COLUMN "current",
DROP COLUMN "flowRate",
DROP COLUMN "gas",
DROP COLUMN "humidity",
DROP COLUMN "kld",
DROP COLUMN "latitude",
DROP COLUMN "light",
DROP COLUMN "longitude",
DROP COLUMN "lpg",
DROP COLUMN "methane",
DROP COLUMN "pH",
DROP COLUMN "power",
DROP COLUMN "pressure",
DROP COLUMN "sensor1",
DROP COLUMN "sensor2",
DROP COLUMN "sensor3",
DROP COLUMN "sensor4",
DROP COLUMN "sensor5",
DROP COLUMN "sound",
DROP COLUMN "tds",
DROP COLUMN "temperature",
DROP COLUMN "totalVolume",
DROP COLUMN "turbidity",
DROP COLUMN "voltage",
ADD COLUMN     "firmwareVersion" TEXT;

-- AlterTable
ALTER TABLE "TemplateSensor" ADD COLUMN     "label" TEXT,
ADD COLUMN     "unit" TEXT;

-- CreateIndex
CREATE INDEX "DeviceData_createdAt_idx" ON "DeviceData"("createdAt");
