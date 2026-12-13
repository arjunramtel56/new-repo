-- AlterTable
ALTER TABLE "plan" ADD COLUMN     "maxBusinesses" INTEGER NOT NULL DEFAULT 1;

-- AlterTable
ALTER TABLE "product" ADD COLUMN     "returnPolicy" TEXT,
ADD COLUMN     "warrantyInfo" TEXT;

-- CreateTable
CREATE TABLE "delivery_zone" (
    "id" TEXT NOT NULL,
    "businessId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "districts" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "chargePaisa" INTEGER NOT NULL DEFAULT 0,
    "freeAbovePaisa" INTEGER,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "delivery_zone_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "delivery_zone_businessId_idx" ON "delivery_zone"("businessId");

-- AddForeignKey
ALTER TABLE "delivery_zone" ADD CONSTRAINT "delivery_zone_businessId_fkey" FOREIGN KEY ("businessId") REFERENCES "organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;
