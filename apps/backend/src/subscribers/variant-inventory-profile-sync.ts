import {
  ContainerRegistrationKeys,
  Modules,
} from "@medusajs/framework/utils";
import type { SubscriberArgs, SubscriberConfig } from "@medusajs/medusa";
import { INVENTORY_OPS_MODULE } from "../modules/inventory-ops";
import {
  ConditionCategory,
  ConditionGradeTier,
} from "../modules/inventory-ops/models";
import InventoryOpsModuleService from "../modules/inventory-ops/service";
import { MERCHANDISING_MODULE } from "../modules/merchandising";
import MerchandisingModuleService from "../modules/merchandising/service";
import { backfillConditionProfileFromMetadata } from "../utils/availability-engine";

interface ProductVariantEventData {
  id?: string;
  product_id?: string;
}

/**
 * Automatically populates indexed `variant_inventory_profile` rows whenever a product
 * or variant is created or updated so new SKUs work immediately without manual backfill.
 */
export default async function variantInventoryProfileSyncHandler({
  event,
  container,
}: SubscriberArgs<ProductVariantEventData>) {
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER);
  const query = container.resolve(ContainerRegistrationKeys.QUERY);
  const link = container.resolve(ContainerRegistrationKeys.LINK);
  const inventoryOps: InventoryOpsModuleService =
    container.resolve(INVENTORY_OPS_MODULE);
  const merchandising: MerchandisingModuleService =
    container.resolve(MERCHANDISING_MODULE);

  const entityId = event.data?.id;
  if (!entityId) return;

  try {
    const isProductEvent = event.name.startsWith("product.");
    const filters = isProductEvent
      ? { product_id: entityId }
      : { id: entityId };

    const { data: variants } = await query.graph({
      entity: "product_variant",
      fields: [
        "id",
        "metadata",
        "inventory_items.inventory_item_id",
      ],
      filters,
    });

    if (!Array.isArray(variants) || variants.length === 0) return;

    const variantIds = variants.map((v: any) => v.id as string);
    const [existingProfiles, gradings] = await Promise.all([
      inventoryOps.listVariantInventoryProfiles({
        product_variant_id: variantIds,
      }),
      merchandising.listConditionGradings({
        product_variant_id: variantIds,
      }),
    ]);

    const profileByVariant = new Map(
      existingProfiles.map((p) => [p.product_variant_id, p])
    );
    const gradingByVariant = new Map(
      gradings.map((g) => [g.product_variant_id, g])
    );

    for (const variant of variants as any[]) {
      const grading = gradingByVariant.get(variant.id);
      const fromMeta = backfillConditionProfileFromMetadata(variant.metadata);

      const gradeMeta = grading
        ? backfillConditionProfileFromMetadata({
            ...(variant.metadata ?? {}),
            condition_grade: grading.grade,
            condition_note: grading.condition_note,
            warranty_months: grading.warranty_months,
          })
        : fromMeta;

      const conditionCategory =
        gradeMeta.condition_category === "open_box"
          ? ConditionCategory.OPEN_BOX
          : gradeMeta.condition_category === "refurbished"
            ? ConditionCategory.REFURBISHED
            : ConditionCategory.NEW;

      const inventoryItemId =
        variant.inventory_items?.[0]?.inventory_item_id ?? null;

      const existing = profileByVariant.get(variant.id);
      const payload = {
        product_variant_id: variant.id as string,
        inventory_item_id: inventoryItemId,
        condition_category: conditionCategory,
        open_box_grade: (gradeMeta.open_box_grade as ConditionGradeTier | null) ?? null,
        refurb_grade: (gradeMeta.refurb_grade as ConditionGradeTier | null) ?? null,
        condition_note: gradeMeta.condition_note ?? null,
        warranty_months: gradeMeta.warranty_months,
        is_preorder: Boolean(gradeMeta.is_preorder),
        is_discontinued: Boolean(gradeMeta.is_discontinued),
      };

      if (existing) {
        await inventoryOps.updateVariantInventoryProfiles({
          id: existing.id,
          ...payload,
        });
      } else {
        try {
          const created = await inventoryOps.createVariantInventoryProfiles(
            payload
          );
          await link
            .create({
              [Modules.PRODUCT]: { product_variant_id: variant.id },
              [INVENTORY_OPS_MODULE]: { variant_inventory_profile_id: created.id },
            })
            .catch(() => undefined);
        } catch {
          const [raceRow] = await inventoryOps.listVariantInventoryProfiles({
            product_variant_id: variant.id,
          });
          if (raceRow) {
            await inventoryOps.updateVariantInventoryProfiles({
              id: raceRow.id,
              ...payload,
            });
          }
        }
      }
    }
  } catch (err: any) {
    logger.warn(
      `[variant-inventory-profile-sync] Failed syncing profile for ${event.name}: ${
        err?.message || String(err)
      }`
    );
  }
}

export const config: SubscriberConfig = {
  event: [
    "product.created",
    "product.updated",
    "product-variant.created",
    "product-variant.updated",
  ],
};
