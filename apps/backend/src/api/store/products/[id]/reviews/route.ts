import { MedusaRequest, MedusaResponse, AuthenticatedMedusaRequest } from "@medusajs/framework";
import { MedusaError } from "@medusajs/framework/utils";
import { REVIEW_MODULE } from "../../../../../modules/review";
import ReviewModuleService from "../../../../../modules/review/service";
import {
  buildApprovedReviewsAggregate,
  ReviewSummaryRecord,
} from "../../../../../utils/review-helpers";
import { createProductReviewWorkflow } from "../../../../../workflows/review/workflows";

export async function GET(req: MedusaRequest, res: MedusaResponse) {
  const { id: productId } = req.params;
  if (!productId) {
    throw new MedusaError(
      MedusaError.Types.INVALID_DATA,
      "Product id is required."
    );
  }

  const reviewService: ReviewModuleService = req.scope.resolve(REVIEW_MODULE);
  const rows = await reviewService.listProductReviews(
    {
      product_id: productId,
      status: "approved",
    },
    {
      order: { created_at: "DESC" },
    }
  );

  const normalized: ReviewSummaryRecord[] = rows.map((r: any) => ({
    id: r.id,
    product_id: r.product_id,
    customer_id: r.customer_id ?? null,
    order_id: r.order_id ?? null,
    author_name: r.author_name || "CoreWave Customer",
    rating: Number(r.rating),
    title: r.title,
    body: r.body,
    status: r.status,
    created_at: r.created_at,
  }));

  const { approved, aggregate } = buildApprovedReviewsAggregate(normalized);

  res.status(200).json({
    reviews: approved,
    count: aggregate.count,
    average_rating: aggregate.average_rating,
    rating_breakdown: aggregate.rating_breakdown,
  });
}

export async function POST(
  req: AuthenticatedMedusaRequest,
  res: MedusaResponse
) {
  const { id: productId } = req.params;
  const customerId = req.auth_context?.actor_id;

  if (!customerId) {
    throw new MedusaError(
      MedusaError.Types.UNAUTHORIZED,
      "Sign in as a customer to submit a review."
    );
  }

  const body = (req.validatedBody ?? req.body ?? {}) as {
    rating?: number;
    title?: string;
    body?: string;
  };

  const { result } = await createProductReviewWorkflow(req.scope).run({
    input: {
      productId,
      customerId,
      rating: Number(body.rating),
      title: String(body.title ?? ""),
      body: String(body.body ?? ""),
    },
  });

  res.status(201).json({
    review: {
      id: result.id,
      product_id: result.product_id,
      status: result.status,
      rating: result.rating,
      title: result.title,
      body: result.body,
      verified_purchase: Boolean(result.order_id),
      created_at: (result as any).created_at,
    },
    message: "Thanks — your review is awaiting moderation",
  });
}
