import {
  listShippingOptionsForCartWithPricingWorkflow,
  listShippingOptionsForCartWorkflow,
} from "@medusajs/core-flows";
import { ContainerRegistrationKeys } from "@medusajs/framework/utils";
import { StepResponse } from "@medusajs/framework/workflows-sdk";
import { resolveVariantsAvailabilityFromContainer } from "../../lib/inventory-availability";
import {
  evaluateAuCartShippingContext,
  SYDNEY_WAREHOUSE_NAME,
} from "../../utils/au-shipping-rules";
import { computeCartDispatchEta } from "../../utils/availability-engine";

async function resolveAuShippingContext(cartId: string, container: any) {
  const query = container.resolve(ContainerRegistrationKeys.QUERY);

  const [{ data: carts }, { data: stockLocations }] = await Promise.all([
    query.graph({
      entity: "cart",
      fields: [
        "id",
        "shipping_address.country_code",
        "shipping_address.postal_code",
        "shipping_address.province",
        "items.id",
        "items.quantity",
        "items.variant.id",
        "items.variant.manage_inventory",
        "items.variant.allow_backorder",
        "items.variant.inventory_items.required_quantity",
        "items.variant.inventory_items.inventory.location_levels.location_id",
        "items.variant.inventory_items.inventory.location_levels.stocked_quantity",
        "items.variant.inventory_items.inventory.location_levels.reserved_quantity",
      ],
      filters: { id: cartId },
    }),
    query.graph({
      entity: "stock_location",
      fields: ["id", "name"],
      filters: { name: SYDNEY_WAREHOUSE_NAME },
    }),
  ]);

  const cart = carts?.[0] ?? null;
  const pickupLocationId = stockLocations?.[0]?.id;
  const baseContext = evaluateAuCartShippingContext(cart, pickupLocationId);

  const variantIds = Array.from(
    new Set(
      ((cart?.items ?? []) as any[])
        .map((it) => it?.variant?.id)
        .filter((id): id is string => typeof id === "string" && Boolean(id))
    )
  );

  if (variantIds.length > 0) {
    const resolvedMap = await resolveVariantsAvailabilityFromContainer(
      container,
      variantIds,
      {
        postalCode: cart?.shipping_address?.postal_code,
        countryCode: cart?.shipping_address?.country_code,
        excludeCartId: cartId,
      }
    );
    const resolvedItems = variantIds
      .map((vid) => resolvedMap[vid])
      .filter(Boolean);
    const eta = computeCartDispatchEta(
      resolvedItems,
      cart?.shipping_address?.postal_code,
      cart?.shipping_address?.country_code || "au"
    );

    return {
      ...baseContext,
      click_and_collect_eligible:
        baseContext.click_and_collect_eligible && eta.pickup_eligible,
      estimated_dispatch_days: eta.max_dispatch_business_days,
      estimated_delivery_days: eta.estimated_delivery_business_days,
    };
  }

  return baseContext;
}

listShippingOptionsForCartWorkflow.hooks.setShippingOptionsContext(
  async ({ cart }, { container }) => {
    const context = await resolveAuShippingContext(cart.id, container);
    return new StepResponse(context);
  }
);

listShippingOptionsForCartWorkflow.hooks.setPricingContext(
  async ({ cart }, { container }) => {
    const context = await resolveAuShippingContext(cart.id, container);
    return new StepResponse({ au_shipping_zone: context.au_shipping_zone });
  }
);

listShippingOptionsForCartWithPricingWorkflow.hooks.setShippingOptionsContext(
  async ({ cart }, { container }) => {
    const context = await resolveAuShippingContext(cart.id, container);
    return new StepResponse(context);
  }
);

listShippingOptionsForCartWithPricingWorkflow.hooks.setCalculatedShippingPricingContext(
  async ({ input }, { container }) => {
    const context = await resolveAuShippingContext(input.cart_id, container);
    return new StepResponse({ au_shipping_zone: context.au_shipping_zone });
  }
);
