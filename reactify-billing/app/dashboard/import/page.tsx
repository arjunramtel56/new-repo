import { importCustomers, importProducts } from "@/actions/import";
import { requireBusiness } from "@/lib/tenant";
import { ErrorAlert } from "@/components/error-alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export const dynamic = "force-dynamic";

export default async function ImportPage({
  searchParams,
}: {
  searchParams: Promise<{
    error?: string;
    type?: string;
    imported?: string;
    skipped?: string;
  }>;
}) {
  await requireBusiness();
  const { error, type, imported, skipped } = await searchParams;
  const importedCount = imported !== undefined ? Number(imported) : null;
  const skippedCount = skipped !== undefined ? Number(skipped) : 0;

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Import from Excel</h1>
        <p className="text-sm text-muted-foreground">
          Load your products and customers from a sheet. The app reads the first sheet of
          an .xlsx, .xls or .csv file. Use up to 5000 rows and 5 MB per file.
        </p>
      </div>

      <ErrorAlert message={error} />

      {importedCount !== null ? (
        <p className="rounded-md bg-emerald-50 p-3 text-sm text-emerald-800">
          Imported {importedCount} {type === "customers" ? "customers" : "products"}.
          {skippedCount > 0
            ? ` Skipped ${skippedCount} duplicate ${skippedCount === 1 ? "row" : "rows"}.`
            : ""}
        </p>
      ) : null}

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Products</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-1 text-sm text-muted-foreground">
            <p>
              The first row must hold the column names. Required columns:{" "}
              <span className="font-medium text-foreground">Name, SKU, Price</span>.
            </p>
            <p>
              Optional columns: Cost, Stock, Low stock, Category, Description. Prices and
              cost are in NPR. Stock starts at 0 when the column is empty. A missing
              category is created. Rows with an existing SKU are skipped.
            </p>
          </div>
          <form action={importProducts} className="space-y-3">
            <div className="space-y-2">
              <Label htmlFor="productsFile">Product file</Label>
              <Input
                id="productsFile"
                name="file"
                type="file"
                accept=".xlsx,.xls,.csv"
                required
              />
            </div>
            <Button type="submit" className="bg-emerald-700 hover:bg-emerald-800">
              Import products
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Customers</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-1 text-sm text-muted-foreground">
            <p>
              The first row must hold the column names. Required column:{" "}
              <span className="font-medium text-foreground">Name</span>.
            </p>
            <p>
              Optional columns: Phone, PAN, Email, Address. A row is skipped when its
              phone already exists. If the phone is empty, the name is compared instead.
            </p>
          </div>
          <form action={importCustomers} className="space-y-3">
            <div className="space-y-2">
              <Label htmlFor="customersFile">Customer file</Label>
              <Input
                id="customersFile"
                name="file"
                type="file"
                accept=".xlsx,.xls,.csv"
                required
              />
            </div>
            <Button type="submit" className="bg-emerald-700 hover:bg-emerald-800">
              Import customers
            </Button>
          </form>
        </CardContent>
      </Card>

      <p className="text-xs text-muted-foreground">
        If any row has a bad value, nothing is imported. Fix the rows shown in the message
        and upload the file again.
      </p>
    </div>
  );
}
