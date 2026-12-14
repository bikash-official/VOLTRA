import { MedusaService } from "@medusajs/framework/utils";
import { Supplier, SupplierProduct } from "./models";

class SupplierModuleService extends MedusaService({
  Supplier,
  SupplierProduct,
}) {}

export default SupplierModuleService;
