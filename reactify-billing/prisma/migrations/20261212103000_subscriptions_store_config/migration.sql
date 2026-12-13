-- Phase 1: subscriptions, store config JSON, plan flags, custom store domain.
-- Additive only: no column or table is removed.

-- CreateEnum
CREATE TYPE "SubscriptionStatus" AS ENUM ('TRIAL', 'ACTIVE', 'PAST_DUE', 'CANCELLED', 'EXPIRED');

-- AlterTable
ALTER TABLE "organization" ADD COLUMN     "storeDomain" TEXT;

-- AlterTable
ALTER TABLE "plan" ADD COLUMN     "allowCustomDomain" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "allowSms" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "maxBranches" INTEGER NOT NULL DEFAULT 1;

-- CreateTable
CREATE TABLE "subscription" (
    "id" TEXT NOT NULL,
    "businessId" TEXT NOT NULL,
    "planId" TEXT NOT NULL,
    "status" "SubscriptionStatus" NOT NULL DEFAULT 'ACTIVE',
    "amountPaisa" INTEGER NOT NULL DEFAULT 0,
    "interval" "PlanInterval" NOT NULL DEFAULT 'MONTH',
    "startedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "currentPeriodEnd" TIMESTAMP(3),
    "cancelledAt" TIMESTAMP(3),
    "provider" TEXT,
    "providerRef" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "subscription_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "store_config" (
    "id" TEXT NOT NULL,
    "businessId" TEXT NOT NULL,
    "theme" JSONB NOT NULL DEFAULT '{}',
    "sections" JSONB NOT NULL DEFAULT '[]',
    "seo" JSONB NOT NULL DEFAULT '{}',
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "store_config_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "subscription_businessId_status_idx" ON "subscription"("businessId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "store_config_businessId_key" ON "store_config"("businessId");

-- CreateIndex
CREATE UNIQUE INDEX "organization_storeDomain_key" ON "organization"("storeDomain");

-- AddForeignKey
ALTER TABLE "subscription" ADD CONSTRAINT "subscription_businessId_fkey" FOREIGN KEY ("businessId") REFERENCES "organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "subscription" ADD CONSTRAINT "subscription_planId_fkey" FOREIGN KEY ("planId") REFERENCES "plan"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "store_config" ADD CONSTRAINT "store_config_businessId_fkey" FOREIGN KEY ("businessId") REFERENCES "organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;
