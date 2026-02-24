-- AlterTable
ALTER TABLE "subscriptions" ADD COLUMN     "dashboardPrice" DOUBLE PRECISION DEFAULT 0,
ADD COLUMN     "entityId" INTEGER,
ADD COLUMN     "entityName" TEXT,
ADD COLUMN     "planCategory" TEXT,
ADD COLUMN     "planName" TEXT,
ADD COLUMN     "razorpayOrderId" TEXT,
ADD COLUMN     "simPrice" DOUBLE PRECISION DEFAULT 0;
