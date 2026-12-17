"use client";

import { Printer } from "lucide-react";
import { markInvoicePrinted } from "@/actions/invoice";
import { Button } from "@/components/ui/button";

export function PrintButton({ invoiceId }: { invoiceId?: string }) {
  async function handlePrint() {
    if (invoiceId) {
      try {
        await markInvoicePrinted(invoiceId);
      } catch {
        // Printing still works when the print count cannot be saved.
      }
    }
    window.print();
  }

  return (
    <Button onClick={handlePrint} className="no-print bg-emerald-700 hover:bg-emerald-800">
      <Printer className="size-4" />
      Print
    </Button>
  );
}
