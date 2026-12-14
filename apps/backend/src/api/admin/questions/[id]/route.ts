import {
  AuthenticatedMedusaRequest,
  MedusaResponse,
} from "@medusajs/framework";
import { MedusaError } from "@medusajs/framework/utils";
import { QuestionStatus } from "../../../../modules/review/models";
import { moderateProductQuestion } from "../../../../workflows/review/question-workflows";

export async function POST(
  req: AuthenticatedMedusaRequest,
  res: MedusaResponse
) {
  const { id: questionId } = req.params;
  const body = (req.validatedBody ?? req.body ?? {}) as {
    status?: string;
    answer?: string;
  };

  if (
    body.status !== QuestionStatus.APPROVED &&
    body.status !== QuestionStatus.REJECTED
  ) {
    throw new MedusaError(
      MedusaError.Types.INVALID_DATA,
      "status must be 'approved' or 'rejected'."
    );
  }

  const staffLabel =
    (req.auth_context?.app_metadata as Record<string, unknown> | undefined)
      ?.email ||
    "CoreWave Hardware Support";

  const { result } = await moderateProductQuestion(req.scope).run({
    input: {
      questionId,
      status: body.status,
      answer: typeof body.answer === "string" ? body.answer : undefined,
      answeredBy:
        typeof staffLabel === "string" ? staffLabel : "CoreWave Hardware Support",
    },
  });

  res.status(200).json({
    question: result,
  });
}
