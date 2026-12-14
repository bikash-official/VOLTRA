import { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework";
import { MedusaError } from "@medusajs/framework/utils";
import { RMA_MODULE } from "../../../modules/rma";
import { RmaType } from "../../../modules/rma/models";
import RmaModuleService from "../../../modules/rma/service";
import { createRmaWorkflow } from "../../../workflows/rma/workflows";

export const GET = async (
  req: AuthenticatedMedusaRequest,
  res: MedusaResponse
) => {
  const customerId = req.auth_context?.actor_id;
  if (!customerId) {
    throw new MedusaError(
      MedusaError.Types.UNAUTHORIZED,
      "Customer authentication required."
    );
  }

  const rmaService: RmaModuleService = req.scope.resolve(RMA_MODULE);
  const rmas = await rmaService.listRmas(
    { customer_id: customerId },
    { relations: ["items"], order: { created_at: "DESC" } }
  );

  res.status(200).json({ rmas });
};

export const POST = async (
  req: AuthenticatedMedusaRequest<any>,
  res: MedusaResponse
) => {
  const customerId = req.auth_context?.actor_id;
  if (!customerId) {
    throw new MedusaError(
      MedusaError.Types.UNAUTHORIZED,
      "Customer authentication required."
    );
  }

  const body = (req.validatedBody ?? req.body ?? {}) as Record<string, any>;
  try {
    const { result } = await createRmaWorkflow(req.scope).run({
      input: {
        order_id: body.order_id,
        enforced_customer_id: customerId,
        customer_id: customerId,
        type: (body.type || RmaType.RETURN) as RmaType,
        reason: body.reason,
        description: body.description ?? null,
        serial_number: body.serial_number ?? null,
        refund_amount: body.refund_amount ?? null,
        actor: customerId,
        items: Array.isArray(body.items) ? body.items : [],
      },
    });

    res.status(201).json({ rma: result });
  } catch (err: any) {
    if (String(err?.message || "").toLowerCase().includes("forbidden")) {
      return res.status(403).json({ message: err.message });
    }
    throw err;
  }
};
