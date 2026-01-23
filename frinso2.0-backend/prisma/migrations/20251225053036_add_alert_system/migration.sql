-- CreateTable
CREATE TABLE "RealTimeAlert" (
    "id" SERIAL NOT NULL,
    "alertName" TEXT NOT NULL,
    "deviceProvisionId" INTEGER NOT NULL,
    "sensorName" TEXT NOT NULL,
    "sensorType" TEXT NOT NULL,
    "operator" TEXT NOT NULL,
    "triggerValue" DOUBLE PRECISION NOT NULL,
    "repeatNotification" BOOLEAN NOT NULL DEFAULT false,
    "email" TEXT NOT NULL,
    "alertStatus" BOOLEAN NOT NULL DEFAULT true,
    "emailStatus" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "RealTimeAlert_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ConsumptionAlert" (
    "id" SERIAL NOT NULL,
    "alertName" TEXT NOT NULL,
    "deviceProvisionId" INTEGER NOT NULL,
    "sensorName" TEXT NOT NULL,
    "sensorType" TEXT NOT NULL,
    "operator" TEXT NOT NULL,
    "periodicity" TEXT NOT NULL,
    "triggerValue" DOUBLE PRECISION NOT NULL,
    "repeatNotification" BOOLEAN NOT NULL DEFAULT false,
    "email" TEXT NOT NULL,
    "phoneNumber" TEXT,
    "alertStatus" BOOLEAN NOT NULL DEFAULT true,
    "emailStatus" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ConsumptionAlert_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DailyKLDAlert" (
    "id" SERIAL NOT NULL,
    "alertName" TEXT NOT NULL,
    "deviceProvisionId" INTEGER NOT NULL,
    "sensorName" TEXT NOT NULL,
    "sensorType" TEXT NOT NULL,
    "operator" TEXT NOT NULL,
    "periodicity" TEXT NOT NULL,
    "triggerValue" DOUBLE PRECISION NOT NULL,
    "repeatNotification" BOOLEAN NOT NULL DEFAULT false,
    "email" TEXT NOT NULL,
    "alertStatus" BOOLEAN NOT NULL DEFAULT true,
    "emailStatus" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "DailyKLDAlert_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "RealTimeAlert_deviceProvisionId_idx" ON "RealTimeAlert"("deviceProvisionId");

-- CreateIndex
CREATE INDEX "RealTimeAlert_alertStatus_idx" ON "RealTimeAlert"("alertStatus");

-- CreateIndex
CREATE INDEX "ConsumptionAlert_deviceProvisionId_idx" ON "ConsumptionAlert"("deviceProvisionId");

-- CreateIndex
CREATE INDEX "ConsumptionAlert_alertStatus_idx" ON "ConsumptionAlert"("alertStatus");

-- CreateIndex
CREATE INDEX "ConsumptionAlert_periodicity_idx" ON "ConsumptionAlert"("periodicity");

-- CreateIndex
CREATE INDEX "DailyKLDAlert_deviceProvisionId_idx" ON "DailyKLDAlert"("deviceProvisionId");

-- CreateIndex
CREATE INDEX "DailyKLDAlert_alertStatus_idx" ON "DailyKLDAlert"("alertStatus");

-- CreateIndex
CREATE INDEX "DailyKLDAlert_periodicity_idx" ON "DailyKLDAlert"("periodicity");

-- AddForeignKey
ALTER TABLE "RealTimeAlert" ADD CONSTRAINT "RealTimeAlert_deviceProvisionId_fkey" FOREIGN KEY ("deviceProvisionId") REFERENCES "DeviceProvision"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ConsumptionAlert" ADD CONSTRAINT "ConsumptionAlert_deviceProvisionId_fkey" FOREIGN KEY ("deviceProvisionId") REFERENCES "DeviceProvision"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DailyKLDAlert" ADD CONSTRAINT "DailyKLDAlert_deviceProvisionId_fkey" FOREIGN KEY ("deviceProvisionId") REFERENCES "DeviceProvision"("id") ON DELETE CASCADE ON UPDATE CASCADE;
