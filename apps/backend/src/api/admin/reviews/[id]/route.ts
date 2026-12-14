import { MedusaRequest, MedusaResponse } from "@medusajs/framework";
import { MedusaError } from "@medusajs/framework/utils";
import { ReviewStatus } from "../../../../modules/review/models";
import { moderateProductReviewWorkflow } from "../../../../workflows/review/workflows";

export async function POST(req: MedusaRequest, res: MedusaResponse) {
  const { id: reviewId } = req.params;
  const body = (req.validatedBody ?? req.body ?? {}) as { status?: string };

  if (
    body.status !== ReviewStatus.APPROVED &&
    body.status !== ReviewStatus.REJECTED
  ) {
    throw new MedusaError(
      MedusaError.Types.INVALID_DATA,
      "status must be 'approved' or 'rejected'."
    );
  }

  const { result } = await moderateProductReviewWorkflow(req.scope).run({
    input: {
      reviewId,
      status: body.status,
    },
  });

  res.status(200).json({
    review: result,
  });
}
