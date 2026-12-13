import { savePage } from "@/actions/cms";
import { PageForm } from "@/components/admin/page-form";
import { ErrorAlert } from "@/components/error-alert";
import { Card, CardContent } from "@/components/ui/card";

export default async function NewPagePage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <h1 className="text-2xl font-semibold tracking-tight">New page</h1>
      <ErrorAlert message={error} />
      <Card>
        <CardContent className="pt-6">
          <PageForm action={savePage} />
        </CardContent>
      </Card>
    </div>
  );
}
