import { MedusaService } from "@medusajs/framework/utils";
import { ContentBlock, ContentPage } from "./models";

class CmsModuleService extends MedusaService({
  ContentPage,
  ContentBlock,
}) {}

export default CmsModuleService;
