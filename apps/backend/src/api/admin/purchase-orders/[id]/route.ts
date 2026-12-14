import { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework";
import { MedusaError } from "@medusajs/framework/utils";
import { PROCUREMENT_MODULE } from "../../../../modules/procurement";
import ProcurementModuleService from "../../../../modules/procurement/service";
import { transitionPurchaseOrderWorkflow } from "../../../../workflows/procurement/workflows";

export const GET = async (
  req: AuthenticatedMedusaRequest,
  res: MedusaResponse
) => {
  const procurement: ProcurementModuleService =
    req.scope.resolve(PROCUREMENT_MODULE);
  const po = await procurement
    .retrievePurchaseOrder(req.params.id, { relations: ["lines", "receipts"] })
    .catch(() => null);

  if (!po) {
    throw new MedusaError(
      MedusaError.Types.NOT_FOUND,
      `Purchase order ${req.params.id} not found.`
    );
  }

  res.json({ purchase_order: po });
};

export const POST = async (
  req: AuthenticatedMedusaRequest<any>,
  res: MedusaResponse
) => {
  const body = (req.validatedBody ?? req.body ?? {}) as Record<string, any>;
  const { result } = await transitionPurchaseOrderWorkflow(req.scope).run({
    input: {
      id: req.params.id,
      status: body.status,
      notes: body.notes,
    },
  });

  res.json({ purchase_order: result });
};
