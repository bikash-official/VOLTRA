import { MiddlewareRoute } from "@medusajs/medusa";
import { storeAfterSalesMiddlewares } from "./after-sales/middlewares";
import { storeApprovalsMiddlewares } from "./approvals/middlewares";
import { storeCartsMiddlewares } from "./carts/middlewares";
import { storeCompaniesMiddlewares } from "./companies/middlewares";
import { storeFreeShippingMiddlewares } from "./free-shipping/middlewares";
import { storeMarketingMiddlewares } from "./marketing/middlewares";
import { storeQuotesMiddlewares } from "./quotes/middlewares";
import { storeReviewsMiddlewares } from "./reviews/middlewares";
import { storeSearchMiddlewares } from "./search/middlewares";
import { storeWishlistMiddlewares } from "./wishlist/middlewares";

export const storeMiddlewares: MiddlewareRoute[] = [
  ...storeCartsMiddlewares,
  ...storeCompaniesMiddlewares,
  ...storeQuotesMiddlewares,
  ...storeFreeShippingMiddlewares,
  ...storeApprovalsMiddlewares,
  ...storeSearchMiddlewares,
  ...storeReviewsMiddlewares,
  ...storeWishlistMiddlewares,
  ...storeAfterSalesMiddlewares,
  ...storeMarketingMiddlewares,
];
