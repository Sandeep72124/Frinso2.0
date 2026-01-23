-- CreateTable
CREATE TABLE "modbus_configs" (
    "id" SERIAL NOT NULL,
    "deviceId" INTEGER NOT NULL,
    "type" TEXT NOT NULL,
    "configJson" JSONB NOT NULL,
    "sensorsJson" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "modbus_configs_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "modbus_configs_deviceId_key" ON "modbus_configs"("deviceId");

-- CreateIndex
CREATE INDEX "modbus_configs_deviceId_idx" ON "modbus_configs"("deviceId");

-- AddForeignKey
ALTER TABLE "modbus_configs" ADD CONSTRAINT "modbus_configs_deviceId_fkey" FOREIGN KEY ("deviceId") REFERENCES "DeviceProvision"("id") ON DELETE CASCADE ON UPDATE CASCADE;
