import { MedusaService } from "@medusajs/framework/utils";
import { CustomerWishlist } from "./models";

class WishlistModuleService extends MedusaService({
  CustomerWishlist,
}) {}

export default WishlistModuleService;
