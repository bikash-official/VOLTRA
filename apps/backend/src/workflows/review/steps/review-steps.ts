import {
  ContainerRegistrationKeys,
  MedusaError,
  Modules,
} from "@medusajs/framework/utils";
import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk";
import { REVIEW_MODULE } from "../../../modules/review";
import { ReviewStatus } from "../../../modules/review/models";
import ReviewModuleService from "../../../modules/review/service";
import { emitAuditableEvent } from "../../../lib/audit-context";
import { validateReviewPayload } from "../../../utils/review-helpers";

export interface CreateProductReviewInput {
  productId: string;
  customerId: string;
  rating: number;
  title: string;
  body: string;
}

export interface ModerateProductReviewInput {
  reviewId: string;
  status: ReviewStatus.APPROVED | ReviewStatus.REJECTED;
}

export const createProductReviewStep = createStep(
  "create-product-review",
  async (input: CreateProductReviewInput, { container }) => {
    const query = container.resolve(ContainerRegistrationKeys.QUERY);
    const link = container.resolve(ContainerRegistrationKeys.LINK);
    const reviewService: ReviewModuleService = container.resolve(REVIEW_MODULE);

    const validated = validateReviewPayload({
      rating: input.rating,
      title: input.title,
      body: input.body,
    });
    if (!validated.valid) {
      throw new MedusaError(
        MedusaError.Types.INVALID_DATA,
        validated.error || "Invalid review payload."
      );
    }

    const { data: products } = await query.graph({
      entity: "product",
      fields: ["id"],
      filters: { id: input.productId },
    });
    if (!products?.length) {
      throw new MedusaError(MedusaError.Types.NOT_FOUND, "Product not found.");
    }

    const { data: customers } = await query.graph({
      entity: "customer",
      fields: ["id", "first_name", "last_name", "email"],
      filters: { id: input.customerId },
    });
    const customer = customers?.[0];
    if (!customer) {
      throw new MedusaError(
        MedusaError.Types.UNAUTHORIZED,
        "Customer authentication required to submit a review."
      );
    }

    const displayName =
      [customer.first_name, customer.last_name]
        .filter((s): s is string => typeof s === "string" && s.trim().length > 0)
        .join(" ")
        .trim() ||
      (typeof customer.email === "string"
        ? customer.email.split("@")[0]
        : "CoreWave Customer");

    // Detect verified purchaser by checking non-canceled customer orders containing this product
    let verifiedOrderId: string | null = null;
    try {
      const { data: orders } = await query.graph({
        entity: "order",
        fields: ["id", "status", "items.product_id"],
        filters: { customer_id: input.customerId },
      });
      const matchedOrder = (orders ?? []).find((order: any) => {
        if (order?.status === "canceled") return false;
        const items = Array.isArray(order?.items) ? order.items : [];
        return items.some((item: any) => item?.product_id === input.productId);
      });
      if (matchedOrder?.id) {
        verifiedOrderId = matchedOrder.id;
      }
    } catch {
      verifiedOrderId = null;
    }

    const created = await reviewService.createProductReviews({
      product_id: input.productId,
      customer_id: input.customerId,
      order_id: verifiedOrderId,
      author_name: displayName,
      rating: validated.rating!,
      title: validated.title!,
      body: validated.body!,
      status: ReviewStatus.PENDING,
    });

    await link.create({
      [Modules.PRODUCT]: {
        product_id: input.productId,
      },
      [REVIEW_MODULE]: {
        product_review_id: created.id,
      },
    });

    return new StepResponse(created, {
      reviewId: created.id,
      productId: input.productId,
    });
  },
  async (compensationInput, { container }) => {
    if (!compensationInput?.reviewId) return;
    const link = container.resolve(ContainerRegistrationKeys.LINK);
    const reviewService: ReviewModuleService = container.resolve(REVIEW_MODULE);
    await link
      .dismiss({
        [Modules.PRODUCT]: {
          product_id: compensationInput.productId,
        },
        [REVIEW_MODULE]: {
          product_review_id: compensationInput.reviewId,
        },
      })
      .catch(() => undefined);
    await reviewService
      .deleteProductReviews(compensationInput.reviewId)
      .catch(() => undefined);
  }
);

export const moderateProductReviewStep = createStep(
  "moderate-product-review",
  async (input: ModerateProductReviewInput, { container }) => {
    const reviewService: ReviewModuleService = container.resolve(REVIEW_MODULE);

    const existing = await reviewService
      .retrieveProductReview(input.reviewId)
      .catch(() => null);
    if (!existing) {
      throw new MedusaError(MedusaError.Types.NOT_FOUND, "Review not found.");
    }

    const updated = await reviewService.updateProductReviews({
      id: input.reviewId,
      status: input.status,
    });

    await emitAuditableEvent(
      container,
      input.status === ReviewStatus.APPROVED
        ? "review.approved"
        : "review.rejected",
      {
        id: updated.id,
        product_id: updated.product_id,
        before: { id: existing.id, status: existing.status },
        after: { id: updated.id, status: updated.status },
      }
    );

    return new StepResponse(updated, {
      reviewId: existing.id,
      previousStatus: existing.status,
    });
  },
  async (compensationInput, { container }) => {
    if (!compensationInput?.reviewId) return;
    const reviewService: ReviewModuleService = container.resolve(REVIEW_MODULE);
    await reviewService
      .updateProductReviews({
        id: compensationInput.reviewId,
        status: compensationInput.previousStatus,
      })
      .catch(() => undefined);
  }
);
