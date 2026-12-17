-- Count how many times an invoice is printed. The first print is the original;
-- every print after that is marked "Copy of Original".
ALTER TABLE "invoice" ADD COLUMN "printCount" INTEGER NOT NULL DEFAULT 0;
