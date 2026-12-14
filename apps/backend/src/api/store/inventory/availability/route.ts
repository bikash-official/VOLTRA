import { MedusaRequest, MedusaResponse } from "@medusajs/framework";
import { ContainerRegistrationKeys, MedusaError } from "@medusajs/framework/utils";
import { resolveVariantsAvailabilityFromContainer } from "../../../../lib/inventory-availability";
import { INVENTORY_OPS_MODULE } from "../../../../modules/inventory-ops";
import InventoryOpsModuleService from "../../../../modules/inventory-ops/service";
import { computeCartDispatchEta } from "../../../../utils/availability-engine";

export const GET = async (req: MedusaRequest, res: MedusaResponse) => {
  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY);
  const inventoryOps: InventoryOpsModuleService =
    req.scope.resolve(INVENTORY_OPS_MODULE);

  const variantIdsParam =
    typeof req.query.variant_ids === "string" ? req.query.variant_ids : "";
  const cartId =
    typeof req.query.cart_id === "string" ? req.query.cart_id.trim() : "";
  const conditionCategory =
    typeof req.query.condition_category === "string"
      ? req.query.condition_category.trim().toLowerCase()
      : "";
  const postalCode =
    typeof req.query.postal_code === "string"
      ? req.query.postal_code.trim()
      : null;
  if (postalCode) {
    if (!/^[A-Za-z0-9\s-]{2,12}$/.test(postalCode) || /[<>]/.test(postalCode)) {
      throw new MedusaError(
        MedusaError.Types.INVALID_DATA,
        "Invalid postal code format."
      );
    }
  }

  const countryCode =
    typeof req.query.country_code === "string"
      ? req.query.country_code.trim().toLowerCase().slice(0, 4)
      : "au";

  if (postalCode && countryCode === "au" && !/^\d{4}$/.test(postalCode)) {
    throw new MedusaError(
      MedusaError.Types.INVALID_DATA,
      "Australian postcodes must be exactly 4 digits."
    );
  }

  let variantIds = variantIdsParam
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, 100);

  let effectivePostal = postalCode;
  let effectiveCountry = countryCode;

  if (cartId) {
    const {
      data: [cart],
    } = await query.graph({
      entity: "cart",
      fields: [
        "id",
        "shipping_address.postal_code",
        "shipping_address.country_code",
        "items.variant_id",
      ],
      filters: { id: cartId },
    });

    if (cart) {
      effectivePostal =
        effectivePostal ?? (cart as any).shipping_address?.postal_code ?? null;
      effectiveCountry =
        (cart as any).shipping_address?.country_code ?? effectiveCountry;
      const cartVariantIds = ((cart as any).items ?? [])
        .map((it: any) => it?.variant_id)
        .filter((id: unknown): id is string => typeof id === "string" && Boolean(id));
      variantIds = Array.from(new Set([...variantIds, ...cartVariantIds]));
    }
  }

  // Indexed query filter on variant_inventory_profile when condition_category is requested
  if (
    variantIds.length === 0 &&
    ["new", "open_box", "refurbished"].includes(conditionCategory)
  ) {
    const matchingProfiles = await inventoryOps.listVariantInventoryProfiles({
      condition_category: conditionCategory as any,
    });
    variantIds = matchingProfiles.map((p) => p.product_variant_id);
  }

  const availability = await resolveVariantsAvailabilityFromContainer(
    req.scope,
    variantIds,
    {
      postalCode: effectivePostal,
      countryCode: effectiveCountry,
      excludeCartId: cartId || null,
    }
  );

  const resolvedList = variantIds
    .map((vid) => availability[vid])
    .filter(Boolean);

  const dispatchEta = cartId
    ? computeCartDispatchEta(resolvedList, effectivePostal, effectiveCountry)
    : variantIds.length > 0
      ? computeCartDispatchEta(resolvedList, effectivePostal, effectiveCountry)
      : null;

  res.json({
    variants: availability,
    dispatch_eta: dispatchEta,
    postal_code: effectivePostal,
    country_code: effectiveCountry,
  });
};
