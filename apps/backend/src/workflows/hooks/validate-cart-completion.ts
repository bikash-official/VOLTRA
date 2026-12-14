import { completeCartWorkflow } from "@medusajs/core-flows";
import { ContainerRegistrationKeys, MedusaError } from "@medusajs/framework/utils";
import { StepResponse } from "@medusajs/framework/workflows-sdk";
import { reserveCartInventory } from "../../lib/inventory-availability";
import { enforceCouponRulesOnCart } from "../../lib/marketing-coupons";
import { checkSpendingLimit } from "../../utils/check-spending-limit";
import { getCartApprovalStatus } from "../../utils/get-cart-approval-status";

completeCartWorkflow.hooks.validate(async ({ cart }, { container }) => {
  const query = container.resolve(ContainerRegistrationKeys.QUERY);

  const {
    data: [queryCart],
  } = await query.graph({
    entity: "cart",
    fields: [
      "id",
      "approvals.*",
      "customer_id",
      "total",
      "promotions.code",
      "items.id",
      "items.variant_id",
      "items.quantity",
      "items.metadata",
    ],
    filters: {
      id: cart.id,
    },
  });

  // Check if cart is pending approval
  const { isPendingApproval } = getCartApprovalStatus(queryCart);

  if (isPendingApproval) {
    throw new MedusaError(
      MedusaError.Types.NOT_ALLOWED,
      "Cart is pending approval"
    );
  }

  // Check if spending limit will be exceeded
  if (queryCart.customer_id) {
    const {
      data: [customer],
    } = await query.graph({
      entity: "customer",
      fields: ["employee.spending_limit"],
      filters: {
        id: queryCart.customer_id,
      },
    });

    if (customer.employee?.spending_limit) {
      const spendLimitExceeded = checkSpendingLimit(
        queryCart as any,
        customer as any
      );

      if (spendLimitExceeded) {
        throw new MedusaError(
          MedusaError.Types.NOT_ALLOWED,
          "Cart total exceeds spending limit"
        );
      }
    }
  }

  // Enforce active reservation & prevent overselling before converting cart into an order
  const activePromoCodes = ((queryCart as any)?.promotions ?? [])
    .map((p: any) => p?.code)
    .filter((c: unknown): c is string => typeof c === "string" && Boolean(c.trim()));
  if (activePromoCodes.length > 0) {
    await enforceCouponRulesOnCart(container, cart.id, activePromoCodes);
  }

  const items = ((queryCart?.items ?? []) as any[])
    .filter((it) => Boolean(it?.variant_id))
    .map((it) => ({
      product_variant_id: it.variant_id as string,
      quantity: Number(it.quantity ?? 1),
      bundle_id:
        typeof it.metadata?.bundle_id === "string"
          ? it.metadata.bundle_id
          : null,
      is_bundle_parent: Boolean(it.metadata?.is_bundle_parent),
    }));

  if (items.length > 0) {
    await reserveCartInventory(container, cart.id, items);
  }

  return new StepResponse(undefined, null);
});
