-- AlterTable
ALTER TABLE "subscription_plans" ADD COLUMN     "maxDevices" INTEGER,
ADD COLUMN     "maxUsers" INTEGER,
ADD COLUMN     "planType" TEXT NOT NULL DEFAULT 'ORGANIZATION',
ADD COLUMN     "supportLevel" TEXT NOT NULL DEFAULT 'Standard';

-- AlterTable
ALTER TABLE "subscriptions" ADD COLUMN     "lastReminderSent" TIMESTAMP(3),
ADD COLUMN     "reminderCount" INTEGER NOT NULL DEFAULT 0;

-- CreateTable
CREATE TABLE "subscription_reminders" (
    "id" SERIAL NOT NULL,
    "subscriptionId" INTEGER NOT NULL,
    "reminderType" TEXT NOT NULL,
    "sentAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "sentTo" TEXT NOT NULL,
    "sentBy" INTEGER,
    "status" TEXT NOT NULL DEFAULT 'SENT',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "subscription_reminders_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "subscription_reminders_subscriptionId_idx" ON "subscription_reminders"("subscriptionId");

-- CreateIndex
CREATE INDEX "subscription_reminders_reminderType_idx" ON "subscription_reminders"("reminderType");

-- CreateIndex
CREATE INDEX "subscription_reminders_sentAt_idx" ON "subscription_reminders"("sentAt");

-- CreateIndex
CREATE INDEX "subscription_plans_planType_idx" ON "subscription_plans"("planType");

-- CreateIndex
CREATE INDEX "subscription_plans_isActive_idx" ON "subscription_plans"("isActive");

-- CreateIndex
CREATE INDEX "subscriptions_subscriptionType_idx" ON "subscriptions"("subscriptionType");

-- AddForeignKey
ALTER TABLE "subscription_reminders" ADD CONSTRAINT "subscription_reminders_subscriptionId_fkey" FOREIGN KEY ("subscriptionId") REFERENCES "subscriptions"("id") ON DELETE CASCADE ON UPDATE CASCADE;
