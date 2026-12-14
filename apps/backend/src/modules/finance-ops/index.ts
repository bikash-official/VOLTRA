import { Module } from "@medusajs/framework/utils";
import FinanceOpsModuleService from "./service";

export const FINANCE_OPS_MODULE = "finance_ops";

export default Module(FINANCE_OPS_MODULE, {
  service: FinanceOpsModuleService,
});
