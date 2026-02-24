-- AlterTable
ALTER TABLE "modbus_configs" ADD COLUMN     "baudRate" INTEGER,
ADD COLUMN     "ipAddress" TEXT,
ADD COLUMN     "parity" INTEGER,
ADD COLUMN     "port" INTEGER,
ADD COLUMN     "sensors" JSONB DEFAULT '[]',
ADD COLUMN     "sleepTime" INTEGER,
ADD COLUMN     "stopBits" INTEGER,
ADD COLUMN     "unitId" INTEGER,
ADD COLUMN     "wordLength" INTEGER,
ALTER COLUMN "configJson" DROP NOT NULL,
ALTER COLUMN "sensorsJson" DROP NOT NULL;
