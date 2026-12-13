import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";

export default async function CmsPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const page = await prisma.page.findUnique({ where: { slug } });
  if (!page || !page.isPublished) notFound();

  return (
    <article className="mx-auto w-full max-w-3xl space-y-4 px-4 py-16">
      <h1 className="text-3xl font-semibold tracking-tight">{page.title}</h1>
      <div className="whitespace-pre-wrap text-muted-foreground">{page.body}</div>
    </article>
  );
}
