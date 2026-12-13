import { prisma } from "@/lib/db";
import { requireBusiness } from "@/lib/tenant";
import { setReviewApproval } from "@/actions/review";
import { formatDateTime } from "@/lib/datetime";
import { ErrorAlert } from "@/components/error-alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export const dynamic = "force-dynamic";

function Stars({ rating }: { rating: number }) {
  return (
    <span className="text-amber-600" aria-label={`${rating} out of 5`}>
      {"★".repeat(Math.max(0, Math.min(5, rating)))}
      <span className="text-slate-300">{"★".repeat(Math.max(0, 5 - rating))}</span>
    </span>
  );
}

export default async function ReviewsPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { organization } = await requireBusiness();
  const { error } = await searchParams;

  const reviews = await prisma.review.findMany({
    where: { businessId: organization.id },
    orderBy: { createdAt: "desc" },
    include: { product: { select: { name: true } }, customer: { select: { name: true } } },
    take: 200,
  });

  const pending = reviews.filter((review) => !review.isApproved).length;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Reviews</h1>
        <p className="text-sm text-muted-foreground">
          Only approved reviews show in the shop. {pending} waiting for you.
        </p>
      </div>

      <ErrorAlert message={error} />

      <Card>
        <CardHeader>
          <CardTitle className="text-base">All reviews</CardTitle>
        </CardHeader>
        <CardContent>
          {reviews.length === 0 ? (
            <p className="py-6 text-sm text-muted-foreground">
              No reviews yet. Customers can review after an order.
            </p>
          ) : (
            <ul className="divide-y">
              {reviews.map((review) => (
                <li key={review.id} className="flex flex-wrap items-start gap-4 py-4">
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-medium">{review.product.name}</p>
                      <Stars rating={review.rating} />
                      <Badge variant={review.isApproved ? "secondary" : "outline"}>
                        {review.isApproved ? "Shown" : "Hidden"}
                      </Badge>
                    </div>
                    {review.title ? <p className="text-sm font-medium">{review.title}</p> : null}
                    <p className="text-sm text-muted-foreground">{review.body}</p>
                    <p className="text-xs text-muted-foreground">
                      {review.customer?.name ?? "Customer"} · {formatDateTime(review.createdAt)}
                    </p>
                  </div>

                  <form action={setReviewApproval} className="flex gap-2">
                    <input type="hidden" name="id" value={review.id} />
                    <input type="hidden" name="approve" value={review.isApproved ? "0" : "1"} />
                    <Button type="submit" variant={review.isApproved ? "ghost" : "outline"} size="sm">
                      {review.isApproved ? "Hide" : "Approve"}
                    </Button>
                  </form>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
