import { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework";
import { publishPrebuiltRecipeWorkflow } from "../../../../../workflows/prebuilt/workflows";

export const POST = async (
  req: AuthenticatedMedusaRequest,
  res: MedusaResponse
) => {
  const { result } = await publishPrebuiltRecipeWorkflow(req.scope).run({
    input: { id: req.params.id },
  });
  res.json({ recipe: result });
};
