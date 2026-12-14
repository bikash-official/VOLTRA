import { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework";
import { deleteRefundReasonWorkflow } from "../../../../../workflows/finance-ops/workflows";

export const DELETE = async (
  req: AuthenticatedMedusaRequest,
  res: MedusaResponse
) => {
  const { result } = await deleteRefundReasonWorkflow(req.scope).run({
    input: { id: req.params.id },
  });
  res.json(result);
};
