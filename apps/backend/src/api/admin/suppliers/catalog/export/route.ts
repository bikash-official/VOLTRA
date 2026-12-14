import { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework";
import { SUPPLIER_MODULE } from "../../../../../modules/supplier";
import { SupplierAvailability } from "../../../../../modules/supplier/models";
import SupplierModuleService from "../../../../../modules/supplier/service";
import { serializeSupplierCatalogCsv } from "../../../../../utils/supplier-adapter";

export const GET = async (
  req: AuthenticatedMedusaRequest,
  res: MedusaResponse
) => {
  const svc: SupplierModuleService = req.scope.resolve(SUPPLIER_MODULE);
  const [suppliers, products] = await Promise.all([
    svc.listSuppliers({}),
    svc.listSupplierProducts({}),
  ]);
  const codeById = new Map(suppliers.map((s) => [s.id, s.code]));

  const csv = serializeSupplierCatalogCsv(
    products.map((p) => ({
      supplier_code: codeById.get(p.supplier_id) || p.supplier_id,
      supplier_sku: p.supplier_sku,
      product_variant_id: p.product_variant_id,
      supplier_cost: p.supplier_cost,
      supplier_availability: p.supplier_availability as SupplierAvailability,
      supplier_eta_days: p.supplier_eta_days,
    }))
  );

  res.setHeader("Content-Type", "text/csv; charset=utf-8");
  res.setHeader(
    "Content-Disposition",
    'attachment; filename="corewave-supplier-catalog.csv"'
  );
  res.status(200).send(csv);
};
