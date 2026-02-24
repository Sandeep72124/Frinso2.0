-- AlterTable
ALTER TABLE "modbus_configs" ALTER COLUMN "sensors" DROP NOT NULL,
ALTER COLUMN "sensors" SET DEFAULT '[]';
