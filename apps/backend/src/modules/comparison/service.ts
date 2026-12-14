import { MedusaService } from "@medusajs/framework/utils";
import { ComparableAttribute } from "./models";

class ComparisonModuleService extends MedusaService({
  ComparableAttribute,
}) {}

export default ComparisonModuleService;
