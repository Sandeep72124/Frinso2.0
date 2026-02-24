/*
  Warnings:

  - You are about to drop the `modbus_configs` table. If the table is not empty, all the data it contains will be lost.

*/
-- DropForeignKey
ALTER TABLE "modbus_configs" DROP CONSTRAINT "modbus_configs_deviceId_fkey";

-- DropTable
DROP TABLE "modbus_configs";

-- CreateTable
CREATE TABLE "ModbusConfig" (
    "id" SERIAL NOT NULL,
    "deviceId" INTEGER NOT NULL,
    "type" TEXT NOT NULL,
    "baudRate" INTEGER,
    "stopBits" INTEGER,
    "parity" INTEGER,
    "wordLength" INTEGER,
    "sleepTime" INTEGER,
    "ipAddress" TEXT,
    "port" INTEGER,
    "unitId" INTEGER,
    "sensors" JSONB NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'INACTIVE',
    "lastAppliedAt" TIMESTAMP(3),
    "failureReason" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ModbusConfig_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "ModbusConfig_deviceId_key" ON "ModbusConfig"("deviceId");

-- CreateIndex
CREATE INDEX "ModbusConfig_deviceId_idx" ON "ModbusConfig"("deviceId");

-- CreateIndex
CREATE INDEX "ModbusConfig_status_idx" ON "ModbusConfig"("status");

-- AddForeignKey
ALTER TABLE "ModbusConfig" ADD CONSTRAINT "ModbusConfig_deviceId_fkey" FOREIGN KEY ("deviceId") REFERENCES "DeviceProvision"("id") ON DELETE CASCADE ON UPDATE CASCADE;
