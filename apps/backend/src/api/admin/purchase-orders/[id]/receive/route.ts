import { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework";
import { receivePurchaseOrderGoodsWorkflow } from "../../../../../workflows/procurement/workflows";
import type { StaffActor } from "../../../../middlewares/authorize-roles";

export const POST = async (
  req: AuthenticatedMedusaRequest<any>,
  res: MedusaResponse
) => {
  const actor = (req as any).staffActor as StaffActor | undefined;
  const body = (req.validatedBody ?? req.body ?? {}) as Record<string, any>;

  const { result } = await receivePurchaseOrderGoodsWorkflow(req.scope).run({
    input: {
      po_id: req.params.id,
      received_by: actor?.email || actor?.id || "purchasing-staff",
      notes: body.notes ?? null,
      items: body.items ?? [],
    },
  });

  res.status(200).json(result);
};
