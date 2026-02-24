-- AlterTable
ALTER TABLE "subscriptions" ADD COLUMN     "activationDate" TEXT,
ADD COLUMN     "isScheduled" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "parentId" INTEGER;

-- AddForeignKey
ALTER TABLE "subscriptions" ADD CONSTRAINT "subscriptions_parentId_fkey" FOREIGN KEY ("parentId") REFERENCES "subscriptions"("id") ON DELETE SET NULL ON UPDATE CASCADE;
