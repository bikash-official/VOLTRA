import { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework";
import { backfillBrandsWorkflow } from "../../../../workflows/brand/workflows";

export const POST = async (
  req: AuthenticatedMedusaRequest,
  res: MedusaResponse
) => {
  const { result } = await backfillBrandsWorkflow(req.scope).run({
    input: {},
  });
  res.json(result);
};
