import { MedusaNextFunction, MedusaRequest, MedusaResponse } from "@medusajs/framework";
import { MiddlewareRoute } from "@medusajs/medusa";
import { enforceCouponRulesOnCart } from "../../../lib/marketing-coupons";

async function enforceCartPromoRulesMiddleware(
  req: MedusaRequest<any>,
  _res: MedusaResponse,
  next: MedusaNextFunction
) {
  const cartId = req.params?.id;
  const codes = Array.isArray(req.body?.promo_codes)
    ? req.body.promo_codes.filter(
        (c: unknown): c is string => typeof c === "string" && Boolean(c.trim())
      )
    : [];

  if (cartId && codes.length > 0) {
    await enforceCouponRulesOnCart(req.scope, cartId, codes);
  }
  next();
}

export const storeMarketingMiddlewares: MiddlewareRoute[] = [
  {
    method: ["POST"],
    matcher: "/store/carts/:id/promotions",
    middlewares: [enforceCartPromoRulesMiddleware],
  },
];
