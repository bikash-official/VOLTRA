import { MedusaService } from "@medusajs/framework/utils";
import { PrebuiltItem, PrebuiltRecipe } from "./models";

class PrebuiltModuleService extends MedusaService({
  PrebuiltRecipe,
  PrebuiltItem,
}) {}

export default PrebuiltModuleService;
