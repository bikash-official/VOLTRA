import { ExecArgs } from "@medusajs/framework/types";
import { ContainerRegistrationKeys } from "@medusajs/framework/utils";
import { updateProductsWorkflow } from "@medusajs/medusa/core-flows";
import initial_data_seed from "../migration-scripts/initial-data-seed";
import { COREWAVE_TEST_PRODUCTS } from "../seed/corewave-au-catalog";

export default async function syncPcBuilderCatalog({ container }: ExecArgs) {
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER);
  const query = container.resolve(ContainerRegistrationKeys.QUERY);

  // 1. Idempotently seed any newly added CoreWave test hardware & inventory
  await initial_data_seed({ container });

  // 2. Backfill structured PC Builder specs into metadata for already-seeded products
  const { data: existingProducts } = await query.graph({
    entity: "product",
    fields: ["id", "handle", "metadata", "variants.id", "variants.sku", "variants.metadata"],
  });

  const productByHandle = new Map<string, any>(
    existingProducts.map((p: any) => [p.handle, p])
  );

  for (const seedProduct of COREWAVE_TEST_PRODUCTS) {
    const existing = productByHandle.get(seedProduct.handle);
    if (!existing) {
      continue;
    }

    const nextProductMetadata = {
      ...(existing.metadata ?? {}),
      ...(seedProduct.specs ?? {}),
    };

    const seedVariantsBySku = new Map(
      seedProduct.variants.map((v) => [v.sku, v])
    );

    const variantUpdates = (existing.variants ?? [])
      .map((variant: any) => {
        const seedVariant = seedVariantsBySku.get(variant.sku);
        if (!seedVariant?.specs) {
          return null;
        }
        return {
          id: variant.id,
          metadata: {
            ...(variant.metadata ?? {}),
            ...seedVariant.specs,
          },
        };
      })
      .filter(Boolean);

    await updateProductsWorkflow(container).run({
      input: {
        products: [
          {
            id: existing.id,
            metadata: nextProductMetadata,
            ...(variantUpdates.length > 0 ? { variants: variantUpdates } : {}),
          },
        ],
      },
    });
  }

  logger.info("Synchronized PC Builder hardware spec metadata across existing products.");
}
