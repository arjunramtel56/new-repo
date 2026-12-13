import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { updatePlan } from "@/actions/plan";
import { PlanForm } from "@/components/admin/plan-form";
import { ErrorAlert } from "@/components/error-alert";
import { Card, CardContent } from "@/components/ui/card";

export default async function EditPlanPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string }>;
}) {
  const { id } = await params;
  const { error } = await searchParams;
  const plan = await prisma.plan.findUnique({ where: { id } });
  if (!plan) notFound();

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <h1 className="text-2xl font-semibold tracking-tight">Edit {plan.name}</h1>
      <ErrorAlert message={error} />
      <Card>
        <CardContent className="pt-6">
          <PlanForm action={updatePlan} plan={plan} />
        </CardContent>
      </Card>
    </div>
  );
}
