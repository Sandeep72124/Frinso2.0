-- CreateTable
CREATE TABLE "device_hwra_configs" (
    "id" SERIAL NOT NULL,
    "deviceId" INTEGER NOT NULL,
    "nocNumber" TEXT,
    "userKey" TEXT,
    "companyName" TEXT,
    "abstractionStructureNumber" TEXT,
    "vendorFirmName" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT false,
    "targetType" TEXT NOT NULL,
    "targetMqttBroker" TEXT,
    "targetMqttTopic" TEXT,
    "targetMqttUsername" TEXT,
    "targetMqttPassword" TEXT,
    "targetHttpUrl" TEXT,
    "targetHttpHeaders" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "device_hwra_configs_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "device_hwra_configs_deviceId_key" ON "device_hwra_configs"("deviceId");

-- CreateIndex
CREATE INDEX "device_hwra_configs_deviceId_idx" ON "device_hwra_configs"("deviceId");

-- AddForeignKey
ALTER TABLE "device_hwra_configs" ADD CONSTRAINT "device_hwra_configs_deviceId_fkey" FOREIGN KEY ("deviceId") REFERENCES "DeviceProvision"("id") ON DELETE CASCADE ON UPDATE CASCADE;
