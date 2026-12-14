import { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework";
import { SUPPLIER_MODULE } from "../../../modules/supplier";
import SupplierModuleService from "../../../modules/supplier/service";
import { DEV_STUB_SUPPLIER_ADAPTER } from "../../../utils/supplier-adapter";
import { upsertSupplierWorkflow } from "../../../workflows/supplier/workflows";

export const GET = async (
  req: AuthenticatedMedusaRequest,
  res: MedusaResponse
) => {
  const svc: SupplierModuleService = req.scope.resolve(SUPPLIER_MODULE);
  const [suppliers, supplierProducts] = await Promise.all([
    svc.listSuppliers({}, { order: { name: "ASC" } }),
    svc.listSupplierProducts({}),
  ]);

  const countBySupplier = new Map<string, number>();
  for (const sp of supplierProducts) {
    countBySupplier.set(
      sp.supplier_id,
      (countBySupplier.get(sp.supplier_id) ?? 0) + 1
    );
  }

  res.json({
    suppliers: suppliers.map((s) => ({
      ...s,
      product_count: countBySupplier.get(s.id) ?? 0,
    })),
    adapter_info: {
      id: DEV_STUB_SUPPLIER_ADAPTER.id,
      is_live: DEV_STUB_SUPPLIER_ADAPTER.isLive,
      disclaimer: DEV_STUB_SUPPLIER_ADAPTER.disclaimer,
    },
  });
};

export const POST = async (
  req: AuthenticatedMedusaRequest<any>,
  res: MedusaResponse
) => {
  const { result } = await upsertSupplierWorkflow(req.scope).run({
    input: req.validatedBody ?? req.body,
  });

  res.status(200).json({ supplier: result });
};
