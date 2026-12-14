import { Module } from "@medusajs/framework/utils";
import InventoryOpsModuleService from "./service";

export const INVENTORY_OPS_MODULE = "inventory_ops";

export default Module(INVENTORY_OPS_MODULE, {
  service: InventoryOpsModuleService,
});
