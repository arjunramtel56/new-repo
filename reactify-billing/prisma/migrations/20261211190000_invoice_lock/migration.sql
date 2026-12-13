-- Issued invoices can never be edited or deleted. Corrections use credit notes.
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
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER invoice_lock_trigger
BEFORE UPDATE OR DELETE ON invoice
FOR EACH ROW EXECUTE FUNCTION invoice_lock();

-- Invoice lines of issued invoices are frozen too.
CREATE OR REPLACE FUNCTION invoice_item_lock() RETURNS trigger AS $$
DECLARE
  parent_status "InvoiceStatus";
BEGIN
  SELECT status INTO parent_status FROM invoice WHERE id = COALESCE(NEW."invoiceId", OLD."invoiceId");
  IF parent_status IS NOT NULL AND parent_status <> 'DRAFT' THEN
    RAISE EXCEPTION 'Lines of an issued invoice cannot change';
  END IF;
  RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER invoice_item_lock_trigger
BEFORE UPDATE OR DELETE ON invoice_item
FOR EACH ROW EXECUTE FUNCTION invoice_item_lock();
