import { ContainerRegistrationKeys, MedusaError } from "@medusajs/framework/utils";
import { StepResponse } from "@medusajs/framework/workflows-sdk";
import { updateCartWorkflow } from "@medusajs/medusa/core-flows";
import { enforceCouponRulesOnCart } from "../../lib/marketing-coupons";
import { getCartApprovalStatus } from "../../utils/get-cart-approval-status";

updateCartWorkflow.hooks.validate(async ({ input, cart }, { container }) => {
  const query = container.resolve(ContainerRegistrationKeys.QUERY);

  const {
    data: [queryCart],
  } = await query.graph({
    entity: "cart",
    fields: ["approvals.*"],
    filters: {
      id: cart.id,
    },
  });

  const { isPendingApproval } = getCartApprovalStatus(queryCart);

  if (isPendingApproval) {
    throw new MedusaError(
      MedusaError.Types.NOT_ALLOWED,
      "Cart is pending approval"
    );
  }

  const incomingCodes = Array.isArray((input as any)?.promo_codes)
    ? ((input as any).promo_codes as unknown[]).filter(
        (c): c is string => typeof c === "string" && Boolean(c.trim())
      )
    : [];
  if (incomingCodes.length > 0) {
    await enforceCouponRulesOnCart(container, cart.id, incomingCodes);
  }

  return new StepResponse(undefined, null);
});
