import { MedusaService } from "@medusajs/framework/utils";
import {
  StockReservation,
  VariantInventoryProfile,
  WarehouseRule,
} from "./models";

class InventoryOpsModuleService extends MedusaService({
  WarehouseRule,
  StockReservation,
  VariantInventoryProfile,
}) {}

export default InventoryOpsModuleService;
