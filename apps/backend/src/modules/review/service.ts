import { MedusaService } from "@medusajs/framework/utils";
import { ProductQuestion, ProductReview } from "./models";

class ReviewModuleService extends MedusaService({
  ProductReview,
  ProductQuestion,
}) {}

export default ReviewModuleService;
