import { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework";
import {
  UpsertSupplierProductInput,
  upsertSupplierProductWorkflow,
} from "../../../../../workflows/supplier/workflows";

export const POST = async (
  req: AuthenticatedMedusaRequest<any>,
  res: MedusaResponse
) => {
  const body = (req.validatedBody ?? req.body ?? {}) as Record<string, any>;
  const { result } = await upsertSupplierProductWorkflow(req.scope).run({
    input: {
      ...body,
      supplier_id: req.params.id,
    } as UpsertSupplierProductInput,
  });

  res.status(200).json({ supplier_product: result });
};
