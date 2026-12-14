export type ReviewStatusValue = "pending" | "approved" | "rejected";

export interface ReviewSummaryRecord {
  id: string;
  product_id: string;
  customer_id: string | null;
  order_id: string | null;
  author_name: string;
  rating: number;
  title: string;
  body: string;
  status: ReviewStatusValue;
  created_at?: string | Date;
}

export interface ReviewBreakdownRow {
  stars: 5 | 4 | 3 | 2 | 1;
  count: number;
  percent: number;
}

export interface ApprovedReviewsAggregate {
  count: number;
  average_rating: number | null;
  rating_breakdown: ReviewBreakdownRow[];
}

export function validateReviewPayload(input: {
  rating: unknown;
  title: unknown;
  body: unknown;
}): {
  valid: boolean;
  error?: string;
  rating?: number;
  title?: string;
  body?: string;
} {
  const numericRating = Number(input.rating);
  if (
    !Number.isInteger(numericRating) ||
    numericRating < 1 ||
    numericRating > 5
  ) {
    return { valid: false, error: "Rating must be an integer between 1 and 5." };
  }

  const title = typeof input.title === "string" ? input.title.trim() : "";
  if (title.length < 3 || title.length > 120) {
    return {
      valid: false,
      error: "Review title must be between 3 and 120 characters.",
    };
  }

  const body = typeof input.body === "string" ? input.body.trim() : "";
  if (body.length < 10 || body.length > 2000) {
    return {
      valid: false,
      error: "Review comment must be between 10 and 2000 characters.",
    };
  }

  const unsafeHtmlRe = /<[^>]*>|javascript:|on\w+\s*=/i;
  if (unsafeHtmlRe.test(title) || unsafeHtmlRe.test(body)) {
    return {
      valid: false,
      error: "HTML or script markup is not permitted in reviews.",
    };
  }

  return {
    valid: true,
    rating: numericRating,
    title,
    body,
  };
}

export function isVerifiedPurchaseReview(review: {
  order_id?: string | null;
}): boolean {
  return typeof review.order_id === "string" && review.order_id.trim().length > 0;
}

export function buildApprovedReviewsAggregate(
  allReviews: ReviewSummaryRecord[]
): {
  approved: Array<
    Omit<ReviewSummaryRecord, "customer_id" | "order_id"> & {
      verified_purchase: boolean;
    }
  >;
  aggregate: ApprovedReviewsAggregate;
} {
  const approvedRaw = allReviews.filter((r) => r.status === "approved");
  const count = approvedRaw.length;

  if (count === 0) {
    return {
      approved: [],
      aggregate: {
        count: 0,
        average_rating: null,
        rating_breakdown: [],
      },
    };
  }

  const totalStars = approvedRaw.reduce((sum, r) => sum + Number(r.rating), 0);
  const average_rating = Number((totalStars / count).toFixed(1));

  const counts = new Map<number, number>([
    [5, 0],
    [4, 0],
    [3, 0],
    [2, 0],
    [1, 0],
  ]);
  for (const r of approvedRaw) {
    const star = Math.min(5, Math.max(1, Math.round(Number(r.rating))));
    counts.set(star, (counts.get(star) ?? 0) + 1);
  }

  const rating_breakdown: ReviewBreakdownRow[] = ([5, 4, 3, 2, 1] as const).map(
    (stars) => {
      const c = counts.get(stars) ?? 0;
      return {
        stars,
        count: c,
        percent: Math.round((c / count) * 100),
      };
    }
  );

  const approved = approvedRaw.map((r) => ({
    id: r.id,
    product_id: r.product_id,
    author_name: r.author_name || "CoreWave Customer",
    rating: Number(r.rating),
    title: r.title,
    body: r.body,
    status: r.status,
    created_at: r.created_at,
    verified_purchase: isVerifiedPurchaseReview(r),
  }));

  return {
    approved,
    aggregate: {
      count,
      average_rating,
      rating_breakdown,
    },
  };
}
