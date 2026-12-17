-- An issued invoice can be cancelled once, with a reason.
ALTER TYPE "InvoiceStatus" ADD VALUE 'CANCELLED';

ALTER TABLE "invoice" ADD COLUMN "cancelReason" TEXT;
ALTER TABLE "invoice" ADD COLUMN "cancelledAt" TIMESTAMP(3);

-- Update the lock: an issued invoice may move to CANCELLED with a reason and a
-- time. Every other change to the money, customer or number stays blocked, and
-- a cancelled invoice is frozen for good.
CREATE OR REPLACE FUNCTION invoice_lock() RETURNS trigger AS $$
BEGIN
  IF TG_OP = 'DELETE' THEN
    IF OLD.status <> 'DRAFT' THEN
      RAISE EXCEPTION 'Issued invoice cannot be deleted';
    END IF;
    RETURN OLD;
  END IF;

  IF OLD.status <> 'DRAFT' THEN
    IF NEW."businessId" <> OLD."businessId"
       OR NEW.number <> OLD.number
       OR NEW."customerId" IS DISTINCT FROM OLD."customerId"
       OR NEW."subtotalPaisa" <> OLD."subtotalPaisa"
       OR NEW."discountPaisa" <> OLD."discountPaisa"
       OR NEW."taxablePaisa" <> OLD."taxablePaisa"
       OR NEW."vatPaisa" <> OLD."vatPaisa"
       OR NEW."totalPaisa" <> OLD."totalPaisa"
       OR NEW."vatRateBp" <> OLD."vatRateBp"
       OR NEW."issuedAt" IS DISTINCT FROM OLD."issuedAt"
    THEN
      RAISE EXCEPTION 'Issued invoice cannot be edited';
    END IF;

    IF OLD.status = 'CANCELLED' THEN
      IF NEW.status <> OLD.status
         OR NEW."cancelReason" IS DISTINCT FROM OLD."cancelReason"
         OR NEW."cancelledAt" IS DISTINCT FROM OLD."cancelledAt"
      THEN
        RAISE EXCEPTION 'Cancelled invoice cannot be changed';
      END IF;
    ELSIF NEW.status <> OLD.status AND NEW.status <> 'CANCELLED' THEN
      RAISE EXCEPTION 'Issued invoice can only change status to CANCELLED';
    ELSIF (NEW."cancelReason" IS DISTINCT FROM OLD."cancelReason"
           OR NEW."cancelledAt" IS DISTINCT FROM OLD."cancelledAt")
          AND NEW.status <> 'CANCELLED'
    THEN
      RAISE EXCEPTION 'Cancel reason needs cancelled status';
    END IF;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;
