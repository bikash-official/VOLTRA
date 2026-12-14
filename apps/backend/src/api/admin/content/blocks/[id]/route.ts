import { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework";
import { deleteContentBlockWorkflow } from "../../../../../workflows/cms/workflows";

export const DELETE = async (
  req: AuthenticatedMedusaRequest,
  res: MedusaResponse
) => {
  const { result } = await deleteContentBlockWorkflow(req.scope).run({
    input: { id: req.params.id },
  });
  res.json(result);
};
