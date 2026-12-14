import { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework";
import {
  deleteComparisonAttributeWorkflow,
  upsertComparisonAttributeWorkflow,
} from "../../../../workflows/comparison/workflows";

export const POST = async (
  req: AuthenticatedMedusaRequest<any>,
  res: MedusaResponse
) => {
  const { result } = await upsertComparisonAttributeWorkflow(req.scope).run({
    input: { ...req.body, id: req.params.id },
  });
  res.json({ attribute: result });
};

export const DELETE = async (
  req: AuthenticatedMedusaRequest,
  res: MedusaResponse
) => {
  const { result } = await deleteComparisonAttributeWorkflow(req.scope).run({
    input: { id: req.params.id },
  });
  res.json(result);
};
