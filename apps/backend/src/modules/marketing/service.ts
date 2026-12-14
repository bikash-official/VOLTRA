import { MedusaService } from "@medusajs/framework/utils";
import { CouponRule, CouponUsage, NewsletterSubscriber } from "./models";

class MarketingModuleService extends MedusaService({
  CouponRule,
  CouponUsage,
  NewsletterSubscriber,
}) {}

export default MarketingModuleService;
