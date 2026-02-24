-- CreateTable
CREATE TABLE "HourlyAggregate" (
    "id" SERIAL NOT NULL,
    "deviceId" INTEGER NOT NULL,
    "sensor" TEXT NOT NULL,
    "hour" TIMESTAMP(3) NOT NULL,
    "avgValue" DOUBLE PRECISION,
    "minValue" DOUBLE PRECISION,
    "maxValue" DOUBLE PRECISION,
    "lastValue" DOUBLE PRECISION,

    CONSTRAINT "HourlyAggregate_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DailyAggregate" (
    "id" SERIAL NOT NULL,
    "deviceId" INTEGER NOT NULL,
    "sensor" TEXT NOT NULL,
    "day" TIMESTAMP(3) NOT NULL,
    "avgValue" DOUBLE PRECISION,
    "minValue" DOUBLE PRECISION,
    "maxValue" DOUBLE PRECISION,
    "lastValue" DOUBLE PRECISION,

    CONSTRAINT "DailyAggregate_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DailyKLD" (
    "id" SERIAL NOT NULL,
    "deviceId" INTEGER NOT NULL,
    "sensor" TEXT NOT NULL,
    "day" TIMESTAMP(3) NOT NULL,
    "kld" DOUBLE PRECISION NOT NULL,

    CONSTRAINT "DailyKLD_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "HourlyAggregate_deviceId_hour_idx" ON "HourlyAggregate"("deviceId", "hour");

-- CreateIndex
CREATE UNIQUE INDEX "HourlyAggregate_deviceId_sensor_hour_key" ON "HourlyAggregate"("deviceId", "sensor", "hour");

-- CreateIndex
CREATE INDEX "DailyAggregate_deviceId_day_idx" ON "DailyAggregate"("deviceId", "day");

-- CreateIndex
CREATE UNIQUE INDEX "DailyAggregate_deviceId_sensor_day_key" ON "DailyAggregate"("deviceId", "sensor", "day");

-- CreateIndex
CREATE UNIQUE INDEX "DailyKLD_deviceId_sensor_day_key" ON "DailyKLD"("deviceId", "sensor", "day");

-- AddForeignKey
ALTER TABLE "HourlyAggregate" ADD CONSTRAINT "HourlyAggregate_deviceId_fkey" FOREIGN KEY ("deviceId") REFERENCES "DeviceProvision"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DailyAggregate" ADD CONSTRAINT "DailyAggregate_deviceId_fkey" FOREIGN KEY ("deviceId") REFERENCES "DeviceProvision"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DailyKLD" ADD CONSTRAINT "DailyKLD_deviceId_fkey" FOREIGN KEY ("deviceId") REFERENCES "DeviceProvision"("id") ON DELETE CASCADE ON UPDATE CASCADE;
