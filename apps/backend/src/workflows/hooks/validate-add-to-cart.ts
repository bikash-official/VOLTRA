import { ContainerRegistrationKeys, MedusaError } from "@medusajs/framework/utils";
import { StepResponse } from "@medusajs/framework/workflows-sdk";
import { addToCartWorkflow } from "@medusajs/medusa/core-flows";
import { reserveCartInventory } from "../../lib/inventory-availability";
import type { BundleLineRequest } from "../../utils/availability-engine";
import { getCartApprovalStatus } from "../../utils/get-cart-approval-status";

addToCartWorkflow.hooks.validate(async ({ input, cart }, { container }) => {
  const query = container.resolve(ContainerRegistrationKeys.QUERY);

  const {
    data: [queryCart],
  } = await query.graph({
    entity: "cart",
    fields: [
      "id",
      "approvals.*",
      "items.id",
      "items.variant_id",
      "items.quantity",
      "items.metadata",
    ],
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

  // Combine current cart items + newly added items by variant & bundle_id so reservation validates total demand
  const qtyByKey = new Map<string, BundleLineRequest>();
  const addReq = (
    variantId: string | undefined,
    qty: number,
    meta?: Record<string, unknown> | null
  ) => {
    if (!variantId || qty <= 0) return;
    const bundleId =
      typeof meta?.bundle_id === "string" ? meta.bundle_id : null;
    const isParent = Boolean(meta?.is_bundle_parent);
    const key = `${variantId}::${bundleId ?? ""}`;
    const existing = qtyByKey.get(key);
    if (existing) {
      existing.quantity += qty;
    } else {
      qtyByKey.set(key, {
        product_variant_id: variantId,
        quantity: qty,
        bundle_id: bundleId,
        is_bundle_parent: isParent,
      });
    }
  };

  for (const item of (queryCart?.items ?? []) as any[]) {
    addReq(item?.variant_id, Number(item?.quantity ?? 0), item?.metadata);
  }
  for (const incoming of (input?.items ?? []) as any[]) {
    addReq(
      incoming?.variant_id,
      Number(incoming?.quantity ?? 0),
      incoming?.metadata
    );
  }

  const combined = Array.from(qtyByKey.values());
  if (combined.length > 0) {
    await reserveCartInventory(container, cart.id, combined);
  }

  return new StepResponse(undefined, null);
});
