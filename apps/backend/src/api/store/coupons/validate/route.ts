import { MedusaRequest, MedusaResponse } from "@medusajs/framework";
import { validateCouponForCartContext } from "../../../../lib/marketing-coupons";

export const POST = async (
  req: MedusaRequest<{
    code?: string;
    cart_id?: string | null;
    subtotal_aud?: number;
    shipping_aud?: number;
    customer_id?: string | null;
    customer_email?: string | null;
    items?: any[];
  }>,
  res: MedusaResponse
) => {
  const code = typeof req.body?.code === "string" ? req.body.code.trim() : "";
  if (!code || code.length > 64) {
    res.status(400).json({
      valid: false,
      code: code.slice(0, 64),
      error: "Please enter a valid promotion code (max 64 characters).",
      reason: "invalid_input",
      discount_aud: 0,
      free_shipping: false,
      eligible_subtotal_aud: 0,
    });
    return;
  }

  const outcome = await validateCouponForCartContext(req.scope, {
    code,
    cart_id: req.body?.cart_id ?? null,
    subtotal_aud: req.body?.subtotal_aud,
    shipping_aud: req.body?.shipping_aud,
    customer_id:
      req.body?.customer_id ?? (req as any).auth_context?.actor_id ?? null,
    customer_email: req.body?.customer_email ?? null,
    items: req.body?.items,
  });

  if (!outcome.valid) {
    res.status(400).json(outcome);
    return;
  }

  res.json(outcome);
};
