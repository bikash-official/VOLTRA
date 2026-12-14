import { MedusaService } from "@medusajs/framework/utils";
import { GoodsReceipt, PurchaseOrder, PurchaseOrderLine } from "./models";

class ProcurementModuleService extends MedusaService({
  PurchaseOrder,
  PurchaseOrderLine,
  GoodsReceipt,
}) {}

export default ProcurementModuleService;
