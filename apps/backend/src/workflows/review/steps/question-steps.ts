import {
  ContainerRegistrationKeys,
  MedusaError,
} from "@medusajs/framework/utils";
import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk";
import { emitAuditableEvent } from "../../../lib/audit-context";
import { REVIEW_MODULE } from "../../../modules/review";
import { QuestionStatus } from "../../../modules/review/models";
import ReviewModuleService from "../../../modules/review/service";

const UNSAFE_HTML_PATTERN = /<[^>]*>|javascript:|on\w+\s*=/i;

export interface CreateProductQuestionInput {
  productId: string;
  customerId: string;
  question: string;
}

export interface ModerateProductQuestionInput {
  questionId: string;
  status: QuestionStatus.APPROVED | QuestionStatus.REJECTED;
  answer?: string | null;
  answeredBy?: string | null;
}

export const createProductQuestionStep = createStep(
  "create-product-question",
  async (input: CreateProductQuestionInput, { container }) => {
    const query = container.resolve(ContainerRegistrationKeys.QUERY);
    const reviewService: ReviewModuleService = container.resolve(REVIEW_MODULE);

    const trimmed = String(input.question ?? "").trim();
    if (trimmed.length < 10 || trimmed.length > 1000) {
      throw new MedusaError(
        MedusaError.Types.INVALID_DATA,
        "Question must be between 10 and 1000 characters."
      );
    }
    if (UNSAFE_HTML_PATTERN.test(trimmed)) {
      throw new MedusaError(
        MedusaError.Types.INVALID_DATA,
        "HTML or script markup is not allowed in product questions."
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
        "Customer authentication required to submit a product question."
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

    const created = await reviewService.createProductQuestions({
      product_id: input.productId,
      customer_id: input.customerId,
      author_name: displayName,
      question: trimmed,
      answer: null,
      answered_by: null,
      answered_at: null,
      status: QuestionStatus.PENDING,
    });

    return new StepResponse(created, { questionId: created.id });
  },
  async (compensationInput, { container }) => {
    if (!compensationInput?.questionId) return;
    const reviewService: ReviewModuleService = container.resolve(REVIEW_MODULE);
    await reviewService
      .deleteProductQuestions(compensationInput.questionId)
      .catch(() => undefined);
  }
);

export const moderateProductQuestionStep = createStep(
  "moderate-product-question",
  async (input: ModerateProductQuestionInput, { container }) => {
    const reviewService: ReviewModuleService = container.resolve(REVIEW_MODULE);

    const existing = await reviewService
      .retrieveProductQuestion(input.questionId)
      .catch(() => null);
    if (!existing) {
      throw new MedusaError(MedusaError.Types.NOT_FOUND, "Question not found.");
    }

    const cleanedAnswer =
      typeof input.answer === "string" ? input.answer.trim() : existing.answer;
    if (cleanedAnswer && UNSAFE_HTML_PATTERN.test(cleanedAnswer)) {
      throw new MedusaError(
        MedusaError.Types.INVALID_DATA,
        "HTML or script markup is not allowed in staff answers."
      );
    }

    const updated = await reviewService.updateProductQuestions({
      id: input.questionId,
      status: input.status,
      answer: cleanedAnswer || null,
      answered_by: cleanedAnswer
        ? input.answeredBy || existing.answered_by || "CoreWave Hardware Support"
        : existing.answered_by,
      answered_at: cleanedAnswer ? new Date() : existing.answered_at,
    });

    await emitAuditableEvent(
      container,
      input.status === QuestionStatus.APPROVED
        ? "product_question.approved"
        : "product_question.rejected",
      {
        id: updated.id,
        product_id: updated.product_id,
        before: {
          id: existing.id,
          status: existing.status,
          answer: existing.answer,
        },
        after: {
          id: updated.id,
          status: updated.status,
          answer: updated.answer,
        },
      }
    );

    return new StepResponse(updated, {
      questionId: existing.id,
      previousStatus: existing.status,
      previousAnswer: existing.answer,
      previousAnsweredBy: existing.answered_by,
      previousAnsweredAt: existing.answered_at,
    });
  },
  async (compensationInput, { container }) => {
    if (!compensationInput?.questionId) return;
    const reviewService: ReviewModuleService = container.resolve(REVIEW_MODULE);
    await reviewService
      .updateProductQuestions({
        id: compensationInput.questionId,
        status: compensationInput.previousStatus,
        answer: compensationInput.previousAnswer,
        answered_by: compensationInput.previousAnsweredBy,
        answered_at: compensationInput.previousAnsweredAt,
      })
      .catch(() => undefined);
  }
);
