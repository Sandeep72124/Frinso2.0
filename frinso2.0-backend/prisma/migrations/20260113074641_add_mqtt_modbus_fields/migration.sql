-- AlterTable
ALTER TABLE "DeviceData" ADD COLUMN     "mqttPayload" JSONB,
ADD COLUMN     "mqttTopic" TEXT;

-- AlterTable
ALTER TABLE "DeviceProvision" ADD COLUMN     "isOnline" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "lastMqttDataAt" TIMESTAMP(3);

-- AlterTable
ALTER TABLE "modbus_configs" ADD COLUMN     "failureReason" TEXT,
ADD COLUMN     "lastAppliedAt" TIMESTAMP(3),
ADD COLUMN     "lastFailedAt" TIMESTAMP(3),
ADD COLUMN     "mqttAcknowledgedAt" TIMESTAMP(3),
ADD COLUMN     "mqttSentAt" TIMESTAMP(3),
ADD COLUMN     "mqttTopic" TEXT,
ADD COLUMN     "status" TEXT NOT NULL DEFAULT 'INACTIVE';

-- CreateIndex
CREATE INDEX "DeviceProvision_isOnline_idx" ON "DeviceProvision"("isOnline");

-- CreateIndex
CREATE INDEX "modbus_configs_status_idx" ON "modbus_configs"("status");

-- CreateIndex
CREATE INDEX "modbus_configs_type_idx" ON "modbus_configs"("type");
