import { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework";
import { ContainerRegistrationKeys } from "@medusajs/framework/utils";
import { PROCUREMENT_MODULE } from "../../../modules/procurement";
import ProcurementModuleService from "../../../modules/procurement/service";
import { SUPPLIER_MODULE } from "../../../modules/supplier";
import SupplierModuleService from "../../../modules/supplier/service";
import { createPurchaseOrderWorkflow } from "../../../workflows/procurement/workflows";
import type { StaffActor } from "../../middlewares/authorize-roles";

export const GET = async (
  req: AuthenticatedMedusaRequest,
  res: MedusaResponse
) => {
  const procurement: ProcurementModuleService =
    req.scope.resolve(PROCUREMENT_MODULE);
  const supplierSvc: SupplierModuleService = req.scope.resolve(SUPPLIER_MODULE);
  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY);

  const [orders, suppliers, { data: locations }] = await Promise.all([
    procurement.listPurchaseOrders(
      {},
      { relations: ["lines", "receipts"], order: { created_at: "DESC" } }
    ),
    supplierSvc.listSuppliers({}),
    query.graph({ entity: "stock_location", fields: ["id", "name"] }),
  ]);

  const supMap = new Map(suppliers.map((s) => [s.id, s]));
  const locMap = new Map((locations as any[]).map((l) => [l.id, l.name]));

  res.json({
    purchase_orders: orders.map((po) => ({
      ...po,
      supplier_name: supMap.get(po.supplier_id)?.name ?? po.supplier_id,
      supplier_code: supMap.get(po.supplier_id)?.code ?? null,
      stock_location_name: locMap.get(po.stock_location_id) ?? po.stock_location_id,
    })),
  });
};

export const POST = async (
  req: AuthenticatedMedusaRequest<any>,
  res: MedusaResponse
) => {
  const actor = (req as any).staffActor as StaffActor | undefined;
  const body = (req.validatedBody ?? req.body ?? {}) as Record<string, any>;

  const { result } = await createPurchaseOrderWorkflow(req.scope).run({
    input: {
      ...body,
      created_by: actor?.email || actor?.id || null,
    } as any,
  });

  res.status(201).json({ purchase_order: result });
};
