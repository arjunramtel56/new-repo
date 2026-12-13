import { prisma } from "@/lib/db";
import { requireBusiness } from "@/lib/tenant";
import { createExpense, deleteExpense } from "@/actions/expense";
import { formatPaisa } from "@/lib/money";
import { formatDate, toDateInput } from "@/lib/datetime";
import { ErrorAlert } from "@/components/error-alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export const dynamic = "force-dynamic";

const CATEGORIES = ["RENT", "SALARY", "UTILITIES", "TRANSPORT", "MARKETING", "GENERAL"];
const METHODS = ["CASH", "BANK", "ESEWA", "KHALTI", "FONEPAY", "CARD"];

export default async function ExpensesPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { organization } = await requireBusiness();
  const { error } = await searchParams;

  const expenses = await prisma.expense.findMany({
    where: { businessId: organization.id },
    orderBy: { spentAt: "desc" },
    take: 100,
  });

  const monthStart = new Date();
  monthStart.setDate(1);
  monthStart.setHours(0, 0, 0, 0);
  const monthTotal = expenses
    .filter((expense) => expense.spentAt >= monthStart)
    .reduce((sum, expense) => sum + expense.amountPaisa, 0);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Expenses</h1>
        <p className="text-sm text-muted-foreground">
          Rent, salary, transport and other shop costs. They show in your profit picture.
        </p>
      </div>

      <ErrorAlert message={error} />

      <Card>
        <CardHeader>
          <CardTitle className="text-base">New expense</CardTitle>
        </CardHeader>
        <CardContent>
          <form action={createExpense} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div className="space-y-2">
              <Label htmlFor="category">Category</Label>
              <Select name="category" defaultValue="GENERAL">
                <SelectTrigger id="category" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {CATEGORIES.map((category) => (
                    <SelectItem key={category} value={category}>
                      {category.charAt(0) + category.slice(1).toLowerCase()}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2 sm:col-span-2">
              <Label htmlFor="description">What was it for?</Label>
              <Input id="description" name="description" placeholder="Shop rent for Poush" required />
            </div>

            <div className="space-y-2">
              <Label htmlFor="amount">Amount (NPR)</Label>
              <Input id="amount" name="amount" inputMode="decimal" placeholder="15000.00" required />
            </div>

            <div className="space-y-2">
              <Label htmlFor="vat">VAT (NPR, optional)</Label>
              <Input id="vat" name="vat" inputMode="decimal" placeholder="0.00" />
            </div>

            <div className="space-y-2">
              <Label htmlFor="spentAt">Date</Label>
              <Input
                id="spentAt"
                name="spentAt"
                type="date"
                defaultValue={toDateInput(new Date())}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="method">Paid by</Label>
              <Select name="method" defaultValue="CASH">
                <SelectTrigger id="method" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {METHODS.map((method) => (
                    <SelectItem key={method} value={method}>
                      {method.charAt(0) + method.slice(1).toLowerCase()}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2 sm:col-span-2">
              <Label htmlFor="receiptUrl">Receipt link (optional)</Label>
              <Input id="receiptUrl" name="receiptUrl" placeholder="https://…" />
            </div>

            <div className="flex items-end">
              <Button type="submit" className="w-full bg-emerald-700 hover:bg-emerald-800">
                Save expense
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex-row items-center justify-between">
          <CardTitle className="text-base">Expense list</CardTitle>
          <p className="text-sm text-muted-foreground">
            This month: {formatPaisa(monthTotal)}
          </p>
        </CardHeader>
        <CardContent>
          {expenses.length === 0 ? (
            <p className="py-6 text-sm text-muted-foreground">No expenses recorded.</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead>Description</TableHead>
                  <TableHead>Paid by</TableHead>
                  <TableHead className="text-right">Amount</TableHead>
                  <TableHead />
                </TableRow>
              </TableHeader>
              <TableBody>
                {expenses.map((expense) => (
                  <TableRow key={expense.id}>
                    <TableCell>{formatDate(expense.spentAt)}</TableCell>
                    <TableCell>{expense.category}</TableCell>
                    <TableCell>{expense.description}</TableCell>
                    <TableCell>{expense.method}</TableCell>
                    <TableCell className="text-right">
                      {formatPaisa(expense.amountPaisa)}
                    </TableCell>
                    <TableCell>
                      <form action={deleteExpense}>
                        <input type="hidden" name="id" value={expense.id} />
                        <Button type="submit" variant="ghost" size="sm">
                          Delete
                        </Button>
                      </form>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
