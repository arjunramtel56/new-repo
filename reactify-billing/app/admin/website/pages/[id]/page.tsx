import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { savePage } from "@/actions/cms";
import { PageForm } from "@/components/admin/page-form";
import { ErrorAlert } from "@/components/error-alert";
import { Card, CardContent } from "@/components/ui/card";

export default async function EditPagePage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string }>;
}) {
  const { id } = await params;
  const { error } = await searchParams;
  const page = await prisma.page.findUnique({ where: { id } });
  if (!page) notFound();

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <h1 className="text-2xl font-semibold tracking-tight">Edit {page.title}</h1>
      <ErrorAlert message={error} />
      <Card>
        <CardContent className="pt-6">
          <PageForm action={savePage} page={page} />
        </CardContent>
      </Card>
    </div>
  );
}
