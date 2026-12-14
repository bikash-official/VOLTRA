import { MedusaService } from "@medusajs/framework/utils";
import {
  AnnouncementSlide,
  Bundle,
  BundleItem,
  Campaign,
  ConditionGrading,
  HomepageSection,
} from "./models";

class MerchandisingModuleService extends MedusaService({
  Campaign,
  HomepageSection,
  Bundle,
  BundleItem,
  ConditionGrading,
  AnnouncementSlide,
}) {}

export default MerchandisingModuleService;
