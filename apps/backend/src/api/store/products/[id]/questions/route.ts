import {
  AuthenticatedMedusaRequest,
  MedusaRequest,
  MedusaResponse,
} from "@medusajs/framework";
import { MedusaError } from "@medusajs/framework/utils";
import { REVIEW_MODULE } from "../../../../../modules/review";
import ReviewModuleService from "../../../../../modules/review/service";
import { createProductQuestion } from "../../../../../workflows/review/question-workflows";

export async function GET(req: MedusaRequest, res: MedusaResponse) {
  const { id: productId } = req.params;
  if (!productId) {
    throw new MedusaError(
      MedusaError.Types.INVALID_DATA,
      "Product id is required."
    );
  }

  const reviewService: ReviewModuleService = req.scope.resolve(REVIEW_MODULE);
  const rows = await reviewService.listProductQuestions(
    {
      product_id: productId,
      status: "approved",
    },
    {
      order: { created_at: "DESC" },
    }
  );

  const questions = rows.map((q: any) => ({
    id: q.id,
    product_id: q.product_id,
    author_name: q.author_name || "CoreWave Customer",
    question: q.question,
    answer: q.answer ?? null,
    answered_by: q.answered_by ?? null,
    answered_at: q.answered_at ?? null,
    created_at: q.created_at,
  }));

  res.status(200).json({
    questions,
    count: questions.length,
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
      "Sign in as a customer to ask a product question."
    );
  }

  const body = (req.validatedBody ?? req.body ?? {}) as {
    question?: string;
  };

  const { result } = await createProductQuestion(req.scope).run({
    input: {
      productId,
      customerId,
      question: String(body.question ?? ""),
    },
  });

  res.status(201).json({
    question: {
      id: result.id,
      product_id: result.product_id,
      status: result.status,
      question: result.question,
      author_name: result.author_name,
      created_at: (result as any).created_at,
    },
    message:
      "Thanks — your question has been sent to our Sydney hardware team and is awaiting moderation.",
  });
}
