/*
  Warnings:

  - You are about to drop the `ModbusConfig` table. If the table is not empty, all the data it contains will be lost.

*/
-- DropForeignKey
ALTER TABLE "ModbusConfig" DROP CONSTRAINT "ModbusConfig_deviceId_fkey";

-- DropTable
DROP TABLE "ModbusConfig";

-- CreateTable
CREATE TABLE "modbus_configs" (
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
    "lastFailedAt" TIMESTAMP(3),
    "failureReason" TEXT,
    "mqttTopic" TEXT,
    "mqttSentAt" TIMESTAMP(3),
    "mqttAcknowledgedAt" TIMESTAMP(3),
    "configJson" JSONB,
    "sensorsJson" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "modbus_configs_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "modbus_configs_deviceId_key" ON "modbus_configs"("deviceId");

-- CreateIndex
CREATE INDEX "modbus_configs_deviceId_idx" ON "modbus_configs"("deviceId");

-- CreateIndex
CREATE INDEX "modbus_configs_status_idx" ON "modbus_configs"("status");

-- CreateIndex
CREATE INDEX "modbus_configs_type_idx" ON "modbus_configs"("type");

-- AddForeignKey
ALTER TABLE "modbus_configs" ADD CONSTRAINT "modbus_configs_deviceId_fkey" FOREIGN KEY ("deviceId") REFERENCES "DeviceProvision"("id") ON DELETE CASCADE ON UPDATE CASCADE;
