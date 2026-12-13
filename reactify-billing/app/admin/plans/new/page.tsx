import { createPlan } from "@/actions/plan";
import { PlanForm } from "@/components/admin/plan-form";
import { ErrorAlert } from "@/components/error-alert";
import { Card, CardContent } from "@/components/ui/card";

export default async function NewPlanPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <h1 className="text-2xl font-semibold tracking-tight">New plan</h1>
      <ErrorAlert message={error} />
      <Card>
        <CardContent className="pt-6">
          <PlanForm action={createPlan} />
        </CardContent>
      </Card>
    </div>
  );
}
