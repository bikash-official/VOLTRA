import { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework";
import { syncSupplierStubFeedWorkflow } from "../../../../../workflows/supplier/workflows";

export const POST = async (
  req: AuthenticatedMedusaRequest,
  res: MedusaResponse
) => {
  const { result } = await syncSupplierStubFeedWorkflow(req.scope).run({
    input: { supplier_id: req.params.id },
  });

  res.status(200).json(result);
};
