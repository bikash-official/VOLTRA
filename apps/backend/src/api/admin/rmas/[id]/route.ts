import { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework";
import { ContainerRegistrationKeys, MedusaError } from "@medusajs/framework/utils";
import { FINANCE_OPS_MODULE } from "../../../../modules/finance-ops";
import FinanceOpsModuleService from "../../../../modules/finance-ops/service";
import { RMA_MODULE } from "../../../../modules/rma";
import { RmaStatus } from "../../../../modules/rma/models";
import RmaModuleService from "../../../../modules/rma/service";
import {
  deleteRmaWorkflow,
  lookupSerialInWorkshopQc,
  transitionRmaWorkflow,
} from "../../../../workflows/rma/workflows";
import type { StaffActor } from "../../../middlewares/authorize-roles";

export const GET = async (
  req: AuthenticatedMedusaRequest,
  res: MedusaResponse
) => {
  const rmaService: RmaModuleService = req.scope.resolve(RMA_MODULE);
  const financeOps: FinanceOpsModuleService =
    req.scope.resolve(FINANCE_OPS_MODULE);
  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY);

  const rma = await rmaService
    .retrieveRma(req.params.id, { relations: ["items"] })
    .catch(() => null);
  if (!rma) {
    throw new MedusaError(
      MedusaError.Types.NOT_FOUND,
      `RMA ${req.params.id} not found.`
    );
  }

  const [{ data: orders }, { data: customers }, serialLookup, refunds] =
    await Promise.all([
      query.graph({
        entity: "order",
        fields: [
          "id",
          "display_id",
          "total",
          "currency_code",
          "payment_collections.captured_amount",
          "payment_collections.payments.id",
          "payment_collections.payments.captured_at",
        ],
        filters: { id: rma.order_id },
      }),
      rma.customer_id
        ? query.graph({
            entity: "customer",
            fields: ["id", "email", "first_name", "last_name"],
            filters: { id: rma.customer_id },
          })
        : Promise.resolve({ data: [] as any[] }),
      lookupSerialInWorkshopQc(req.scope, rma.serial_number, rma.order_id),
      financeOps.listCorewaveRefundRecords({ order_id: rma.order_id }),
    ]);

  res.json({
    rma,
    order: (orders as any[])[0] ?? null,
    customer: (customers as any[])[0] ?? null,
    serial_lookup: serialLookup,
    refunds,
  });
};

export const POST = async (
  req: AuthenticatedMedusaRequest<any>,
  res: MedusaResponse
) => {
  const actor = (req as any).staffActor as StaffActor | undefined;
  const body = (req.validatedBody ?? req.body ?? {}) as Record<string, any>;

  const { result } = await transitionRmaWorkflow(req.scope).run({
    input: {
      id: req.params.id,
      status: body.status as RmaStatus,
      note: body.note ?? null,
      technician_notes: body.technician_notes ?? undefined,
      refund_amount:
        body.refund_amount !== undefined ? body.refund_amount : undefined,
      refund_reason_code: body.refund_reason_code ?? null,
      replacement_product_variant_id:
        body.replacement_product_variant_id !== undefined
          ? body.replacement_product_variant_id
          : undefined,
      issue_refund: Boolean(body.issue_refund),
      actor: actor?.email || actor?.id || "support-staff",
    },
  });

  res.json({ rma: result });
};

export const DELETE = async (
  req: AuthenticatedMedusaRequest,
  res: MedusaResponse
) => {
  const { result } = await deleteRmaWorkflow(req.scope).run({
    input: { id: req.params.id },
  });
  res.json(result);
};
