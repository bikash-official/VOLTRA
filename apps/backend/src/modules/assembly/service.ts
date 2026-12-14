import { MedusaService } from "@medusajs/framework/utils";
import { AssemblyWorkOrder } from "./models";

class AssemblyModuleService extends MedusaService({
  AssemblyWorkOrder,
}) {}

export default AssemblyModuleService;
