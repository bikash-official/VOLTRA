import { MedusaContainer } from "@medusajs/framework";
import {
  ContainerRegistrationKeys,
  ModuleRegistrationName,
  Modules,
  ProductStatus,
} from "@medusajs/framework/utils";
import {
  createApiKeysWorkflow,
  createCollectionsWorkflow,
  createCustomerAccountWorkflow,
  createInventoryLevelsWorkflow,
  createPricePreferencesWorkflow,
  createProductCategoriesWorkflow,
  createProductTypesWorkflow,
  createProductsWorkflow,
  createRegionsWorkflow,
  createSalesChannelsWorkflow,
  createShippingOptionsWorkflow,
  createShippingProfilesWorkflow,
  createStockLocationsWorkflow,
  createStoresWorkflow,
  createTaxRateRulesWorkflow,
  createTaxRatesWorkflow,
  createTaxRegionsWorkflow,
  createUserAccountWorkflow,
  linkSalesChannelsToApiKeyWorkflow,
  linkSalesChannelsToStockLocationWorkflow,
  updatePricePreferencesWorkflow,
  updateProductsWorkflow,
  updateRegionsWorkflow,
  updateStoresWorkflow,
  updateUsersWorkflow,
} from "@medusajs/medusa/core-flows";
import { getStripePaymentConfig } from "../lib/stripe-config";
import {
  COREWAVE_CATEGORIES,
  COREWAVE_COLLECTIONS,
  COREWAVE_TEST_PRODUCTS,
} from "../seed/corewave-au-catalog";
import { SYDNEY_WAREHOUSE_NAME } from "../utils/au-shipping-rules";
import { DEFAULT_REGION_STORE_POLICIES } from "../utils/region-store-policies";
import { ModuleCompanySpendingLimitResetFrequency } from "../types/company/module";
import { seedInitialMerchandising } from "../seed/merchandising-seed";
import { seedInitialFinanceOps } from "../seed/finance-ops-seed";
import { seedInitialPhase104e } from "../seed/phase-10-4e-seed";
import type { StaffRole } from "../lib/rbac";
import {
  MELBOURNE_PARTNER_HUB_NAME,
  seedInitialSuppliersAndInventoryOps,
} from "../seed/supplier-ops-seed";
import { createCompaniesWorkflow } from "../workflows/company/workflows";
import { createEmployeesWorkflow } from "../workflows/employee/workflows";

export default async function initial_data_seed({
  container,
}: {
  container: MedusaContainer;
}) {
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER);
  const query = container.resolve(ContainerRegistrationKeys.QUERY);
  const link = container.resolve(ContainerRegistrationKeys.LINK);
  const fulfillmentModuleService = container.resolve(
    ModuleRegistrationName.FULFILLMENT
  );

  const backendUrl = (
    process.env.MEDUSA_BACKEND_URL || "http://localhost:9000"
  ).replace(/\/$/, "");

  logger.info("Seeding CoreWave Australia-first store configuration...");

  // 1. Sales Channel
  const { data: existingSalesChannels } = await query.graph({
    entity: "sales_channel",
    fields: ["id", "name"],
    filters: { name: "Default Sales Channel" },
  });

  const defaultSalesChannel = existingSalesChannels[0]
    ? existingSalesChannels[0]
    : (
        await createSalesChannelsWorkflow(container).run({
          input: {
            salesChannelsData: [
              {
                name: "Default Sales Channel",
                description: "CoreWave Australia Online Storefront",
              },
            ],
          },
        })
      ).result[0];

  // 2. Publishable API Key
  const { data: existingApiKeys } = await query.graph({
    entity: "api_key",
    fields: ["id", "title", "token"],
    filters: { type: "publishable" },
  });

  let publishableApiKey: { id: string; title?: string; token?: string } =
    existingApiKeys[0];
  if (!publishableApiKey) {
    const {
      result: [createdKey],
    } = await createApiKeysWorkflow(container).run({
      input: {
        api_keys: [
          {
            title: "CoreWave Publishable API Key",
            type: "publishable",
            created_by: "",
          },
        ],
      },
    });
    publishableApiKey = createdKey;

    await linkSalesChannelsToApiKeyWorkflow(container).run({
      input: {
        id: publishableApiKey.id,
        add: [defaultSalesChannel.id],
      },
    });
  }

  // 3. Store with AUD default + USD multi-currency readiness
  const { data: existingStores } = await query.graph({
    entity: "store",
    fields: ["id", "name"],
  });

  if (existingStores.length === 0) {
    await createStoresWorkflow(container).run({
      input: {
        stores: [
          {
            name: "CoreWave Commerce",
            supported_currencies: [
              {
                currency_code: "aud",
                is_default: true,
              },
              {
                currency_code: "usd",
                is_default: false,
              },
            ],
            default_sales_channel_id: defaultSalesChannel.id,
          },
        ],
      },
    });
  } else {
    await updateStoresWorkflow(container).run({
      input: {
        selector: { id: existingStores[0].id },
        update: {
          name: "CoreWave Commerce",
          supported_currencies: [
            {
              currency_code: "aud",
              is_default: true,
            },
            {
              currency_code: "usd",
              is_default: false,
            },
          ],
          default_sales_channel_id: defaultSalesChannel.id,
        },
      },
    });
  }

  // 4. Australia Region (AUD, automatic_taxes, invoice dev provider + Stripe when configured)
  const stripeEnabled = getStripePaymentConfig().enabled;
  const desiredRegionProviders = stripeEnabled
    ? ["pp_system_default", "pp_stripe_stripe"]
    : ["pp_system_default"];

  const { data: existingRegions } = await query.graph({
    entity: "region",
    fields: ["id", "name", "currency_code", "payment_providers.id"],
    filters: { name: "Australia" },
  });

  let australiaRegion: {
    id: string;
    name?: string | null;
    currency_code?: string | null;
    payment_providers?: Array<{ id?: string | null } | null> | null;
  } = existingRegions[0];
  if (!australiaRegion) {
    const { result: regionResult } = await createRegionsWorkflow(container).run(
      {
        input: {
          regions: [
            {
              name: "Australia",
              currency_code: "aud",
              countries: ["au"],
              automatic_taxes: true,
              payment_providers: desiredRegionProviders,
              metadata: DEFAULT_REGION_STORE_POLICIES,
            },
          ],
        },
      }
    );
    australiaRegion = regionResult[0];
  } else if (stripeEnabled) {
    const currentProviderIds = new Set(
      (australiaRegion.payment_providers ?? [])
        .map((p) => p?.id)
        .filter((id): id is string => Boolean(id))
    );
    if (!currentProviderIds.has("pp_stripe_stripe")) {
      const mergedProviders = Array.from(
        new Set([...currentProviderIds, ...desiredRegionProviders])
      );
      await updateRegionsWorkflow(container).run({
        input: {
          selector: { id: australiaRegion.id },
          update: {
            payment_providers: mergedProviders,
          },
        },
      });
      logger.info(
        `[corewave-seed] Linked pp_stripe_stripe to Australia region (${australiaRegion.id}).`
      );
    }
  }

  // 5. Tax-inclusive pricing preference for Australia & AUD (10% GST included in retail prices)
  const { data: existingPricePreferences } = await query.graph({
    entity: "price_preference",
    fields: ["id", "attribute", "value", "is_tax_inclusive"],
  });

  const existingRegionPref = existingPricePreferences.find(
    (p: any) => p.attribute === "region_id" && p.value === australiaRegion.id
  );
  const existingAudPref = existingPricePreferences.find(
    (p: any) => p.attribute === "currency_code" && p.value === "aud"
  );

  const preferencesToCreate = [
    ...(!existingRegionPref
      ? [
          {
            attribute: "region_id",
            value: australiaRegion.id,
            is_tax_inclusive: true,
          },
        ]
      : []),
    ...(!existingAudPref
      ? [
          {
            attribute: "currency_code",
            value: "aud",
            is_tax_inclusive: true,
          },
        ]
      : []),
  ];

  if (preferencesToCreate.length > 0) {
    await createPricePreferencesWorkflow(container).run({
      input: preferencesToCreate,
    });
  }

  const preferenceIdsToEnable = [existingRegionPref, existingAudPref]
    .filter((p: any) => p && !p.is_tax_inclusive)
    .map((p: any) => p.id);

  if (preferenceIdsToEnable.length > 0) {
    await updatePricePreferencesWorkflow(container).run({
      input: {
        selector: { id: preferenceIdsToEnable },
        update: { is_tax_inclusive: true },
      },
    });
  }

  // 6. Product Types (Tax categories) & Australian 10% GST Tax Region + Exemption Rule
  const { data: existingProductTypes } = await query.graph({
    entity: "product_type",
    fields: ["id", "value"],
  });

  let standardProductType: { id: string; value?: string } | undefined =
    existingProductTypes.find(
      (pt: any) => pt.value === "Standard Taxable Hardware"
    );
  let exemptProductType: { id: string; value?: string } | undefined =
    existingProductTypes.find((pt: any) => pt.value === "GST-Exempt");

  if (!standardProductType || !exemptProductType) {
    const typesToCreate: { value: string }[] = [];
    if (!standardProductType) {
      typesToCreate.push({ value: "Standard Taxable Hardware" });
    }
    if (!exemptProductType) {
      typesToCreate.push({ value: "GST-Exempt" });
    }

    const { result: createdTypes } = await createProductTypesWorkflow(
      container
    ).run({
      input: {
        product_types: typesToCreate,
      },
    });

    standardProductType =
      standardProductType ??
      createdTypes.find((pt) => pt.value === "Standard Taxable Hardware");
    exemptProductType =
      exemptProductType ??
      createdTypes.find((pt) => pt.value === "GST-Exempt");
  }

  const { data: existingTaxRegions } = await query.graph({
    entity: "tax_region",
    fields: ["id", "country_code"],
    filters: { country_code: "au" },
  });

  let auTaxRegion: { id: string; country_code?: string } =
    existingTaxRegions[0];
  if (!auTaxRegion) {
    const { result: taxRegions } = await createTaxRegionsWorkflow(container).run(
      {
        input: [
          {
            country_code: "au",
            provider_id: "tp_system",
            default_tax_rate: {
              name: "GST",
              code: "GST",
              rate: 10,
              metadata: {
                description:
                  "Australian Goods and Services Tax (10% standard rate, subject to business tax obligations)",
              },
            },
          },
        ],
      }
    );
    auTaxRegion = taxRegions[0];

    // Add 0% GST-Exempt tax rate overridden by the "GST-Exempt" product type
    if (exemptProductType) {
      const { result: exemptRates } = await createTaxRatesWorkflow(
        container
      ).run({
        input: [
          {
            tax_region_id: auTaxRegion.id,
            name: "GST-Free / Exempt",
            code: "GST_FREE",
            rate: 0,
            is_default: false,
            metadata: {
              description: "0% GST override for GST-Exempt product types",
            },
          },
        ],
      });

      if (exemptRates[0]) {
        await createTaxRateRulesWorkflow(container).run({
          input: {
            rules: [
              {
                tax_rate_id: exemptRates[0].id,
                reference: "product_type",
                reference_id: exemptProductType.id,
              },
            ],
          },
        });
      }
    }
  }

  // 7. Sydney Local Development Warehouse (Stock Location)
  const { data: existingLocations } = await query.graph({
    entity: "stock_location",
    fields: ["id", "name"],
    filters: { name: SYDNEY_WAREHOUSE_NAME },
  });

  let sydneyWarehouse: { id: string; name?: string } = existingLocations[0];
  if (!sydneyWarehouse) {
    const { result: stockLocationResult } = await createStockLocationsWorkflow(
      container
    ).run({
      input: {
        locations: [
          {
            name: SYDNEY_WAREHOUSE_NAME,
            address: {
              address_1: "Unit 1, Test Logistics Park (Dev Placeholder)",
              city: "Sydney",
              province: "AU-NSW",
              postal_code: "2000",
              country_code: "AU",
            },
          },
        ],
      },
    });
    sydneyWarehouse = stockLocationResult[0];

    await link.create({
      [Modules.STOCK_LOCATION]: {
        stock_location_id: sydneyWarehouse.id,
      },
      [Modules.FULFILLMENT]: {
        fulfillment_provider_id: "manual_manual",
      },
    });

    await linkSalesChannelsToStockLocationWorkflow(container).run({
      input: {
        id: sydneyWarehouse.id,
        add: [defaultSalesChannel.id],
      },
    });
  }

  // 7b. Second Warehouse: Melbourne Partner Hub (Dev Placeholder)
  const { data: existingMelbourne } = await query.graph({
    entity: "stock_location",
    fields: ["id", "name"],
    filters: { name: MELBOURNE_PARTNER_HUB_NAME },
  });

  let melbourneWarehouse: { id: string; name?: string } = existingMelbourne[0];
  if (!melbourneWarehouse) {
    const { result: melbResult } = await createStockLocationsWorkflow(
      container
    ).run({
      input: {
        locations: [
          {
            name: MELBOURNE_PARTNER_HUB_NAME,
            address: {
              address_1: "Unit 4, Tullamarine Partner Park (Dev Placeholder)",
              city: "Melbourne",
              province: "AU-VIC",
              postal_code: "3000",
              country_code: "AU",
            },
          },
        ],
      },
    });
    melbourneWarehouse = melbResult[0];

    await link.create({
      [Modules.STOCK_LOCATION]: {
        stock_location_id: melbourneWarehouse.id,
      },
      [Modules.FULFILLMENT]: {
        fulfillment_provider_id: "manual_manual",
      },
    });

    await linkSalesChannelsToStockLocationWorkflow(container).run({
      input: {
        id: melbourneWarehouse.id,
        add: [defaultSalesChannel.id],
      },
    });
  }

  // 8. Shipping Profile, Fulfillment Set & AU Placeholder Shipping Options
  const { data: existingProfiles } = await query.graph({
    entity: "shipping_profile",
    fields: ["id", "name"],
    filters: { name: "Default" },
  });

  const shippingProfile = existingProfiles[0]
    ? existingProfiles[0]
    : (
        await createShippingProfilesWorkflow(container).run({
          input: {
            data: [
              {
                name: "Default",
                type: "default",
              },
            ],
          },
        })
      ).result[0];

  const { data: existingFulfillmentSets } = await query.graph({
    entity: "fulfillment_set",
    fields: ["id", "name"],
    filters: { name: "Sydney Warehouse Delivery & Pickup" },
  });

  if (existingFulfillmentSets.length === 0) {
    const fulfillmentSet = await fulfillmentModuleService.createFulfillmentSets({
      name: "Sydney Warehouse Delivery & Pickup",
      type: "shipping",
      service_zones: [
        {
          name: "Australia",
          geo_zones: [
            {
              country_code: "au",
              type: "country",
            },
          ],
        },
      ],
    });

    await link.create({
      [Modules.STOCK_LOCATION]: {
        stock_location_id: sydneyWarehouse.id,
      },
      [Modules.FULFILLMENT]: {
        fulfillment_set_id: fulfillmentSet.id,
      },
    });

    await link
      .create({
        [Modules.STOCK_LOCATION]: {
          stock_location_id: melbourneWarehouse.id,
        },
        [Modules.FULFILLMENT]: {
          fulfillment_set_id: fulfillmentSet.id,
        },
      })
      .catch(() => undefined);

    const serviceZoneId = fulfillmentSet.service_zones[0].id;

    await createShippingOptionsWorkflow(container).run({
      input: [
        {
          name: "Standard Shipping — Metro AU (Dev Placeholder)",
          price_type: "flat",
          provider_id: "manual_manual",
          service_zone_id: serviceZoneId,
          shipping_profile_id: shippingProfile.id,
          type: {
            label: "Standard Metro (Dev Placeholder)",
            description:
              "Placeholder flat rate via manual_manual (2-5 business days). Free on orders $199+ AUD.",
            code: "standard",
          },
          prices: [
            {
              currency_code: "aud",
              amount: 12,
            },
            {
              currency_code: "usd",
              amount: 10,
            },
            {
              region_id: australiaRegion.id,
              amount: 12,
            },
            {
              currency_code: "aud",
              amount: 0,
              rules: [
                {
                  attribute: "item_total",
                  operator: "gte",
                  value: 199,
                },
              ],
            },
          ],
          rules: [
            {
              attribute: "enabled_in_store",
              value: "true",
              operator: "eq",
            },
            {
              attribute: "is_return",
              value: "false",
              operator: "eq",
            },
            {
              attribute: "au_shipping_zone",
              value: ["metro", "unknown"],
              operator: "in",
            },
          ],
        },
        {
          name: "Standard Shipping — Regional & Remote AU (Dev Placeholder)",
          price_type: "flat",
          provider_id: "manual_manual",
          service_zone_id: serviceZoneId,
          shipping_profile_id: shippingProfile.id,
          type: {
            label: "Standard Regional (Dev Placeholder)",
            description:
              "Placeholder regional rate via manual_manual (3-7 business days). Free on orders $299+ AUD.",
            code: "standard_regional",
          },
          prices: [
            {
              currency_code: "aud",
              amount: 18,
            },
            {
              currency_code: "usd",
              amount: 14,
            },
            {
              region_id: australiaRegion.id,
              amount: 18,
            },
            {
              currency_code: "aud",
              amount: 0,
              rules: [
                {
                  attribute: "item_total",
                  operator: "gte",
                  value: 299,
                },
              ],
            },
          ],
          rules: [
            {
              attribute: "enabled_in_store",
              value: "true",
              operator: "eq",
            },
            {
              attribute: "is_return",
              value: "false",
              operator: "eq",
            },
            {
              attribute: "au_shipping_zone",
              value: ["regional", "remote"],
              operator: "in",
            },
          ],
        },
        {
          name: "Express Shipping — AU Metro & Regional (Dev Placeholder)",
          price_type: "flat",
          provider_id: "manual_manual",
          service_zone_id: serviceZoneId,
          shipping_profile_id: shippingProfile.id,
          type: {
            label: "Express (Dev Placeholder)",
            description:
              "Placeholder express rate via manual_manual (1-2 business days). Unavailable for remote postcodes.",
            code: "express",
          },
          prices: [
            {
              currency_code: "aud",
              amount: 24,
            },
            {
              currency_code: "usd",
              amount: 18,
            },
            {
              region_id: australiaRegion.id,
              amount: 24,
            },
          ],
          rules: [
            {
              attribute: "enabled_in_store",
              value: "true",
              operator: "eq",
            },
            {
              attribute: "is_return",
              value: "false",
              operator: "eq",
            },
            {
              attribute: "express_eligible",
              value: "true",
              operator: "eq",
            },
          ],
        },
        {
          name: "Click & Collect — Sydney Development Warehouse (Dev Placeholder)",
          price_type: "flat",
          provider_id: "manual_manual",
          service_zone_id: serviceZoneId,
          shipping_profile_id: shippingProfile.id,
          type: {
            label: "Click & Collect (Sydney)",
            description:
              "Eligible for Greater Sydney postcodes when all items are in stock at the Sydney Development Warehouse.",
            code: "click_and_collect",
          },
          prices: [
            {
              currency_code: "aud",
              amount: 0,
            },
            {
              currency_code: "usd",
              amount: 0,
            },
            {
              region_id: australiaRegion.id,
              amount: 0,
            },
          ],
          rules: [
            {
              attribute: "enabled_in_store",
              value: "true",
              operator: "eq",
            },
            {
              attribute: "is_return",
              value: "false",
              operator: "eq",
            },
            {
              attribute: "click_and_collect_eligible",
              value: "true",
              operator: "eq",
            },
          ],
        },
      ],
    });
  }

  // 9. Collections
  const { data: existingCollections } = await query.graph({
    entity: "product_collection",
    fields: ["id", "handle"],
  });

  const collectionsToCreate = COREWAVE_COLLECTIONS.filter(
    (c) => !existingCollections.some((ec: any) => ec.handle === c.handle)
  );

  if (collectionsToCreate.length > 0) {
    await createCollectionsWorkflow(container).run({
      input: { collections: collectionsToCreate },
    });
  }

  const { data: allCollections } = await query.graph({
    entity: "product_collection",
    fields: ["id", "handle"],
  });
  const collectionIdByHandle = new Map<string, string>(
    allCollections.map((c: any) => [c.handle, c.id])
  );

  // 10. 14 CoreWave Hardware Categories
  const { data: existingCategories } = await query.graph({
    entity: "product_category",
    fields: ["id", "handle", "name"],
  });

  const categoriesToCreate = COREWAVE_CATEGORIES.filter(
    (cat) => !existingCategories.some((ec: any) => ec.handle === cat.handle)
  ).map((cat, index) => ({
    name: cat.name,
    handle: cat.handle,
    description: cat.description,
    is_active: true,
    rank: index,
  }));

  if (categoriesToCreate.length > 0) {
    await createProductCategoriesWorkflow(container).run({
      input: { product_categories: categoriesToCreate },
    });
  }

  const { data: allCategories } = await query.graph({
    entity: "product_category",
    fields: ["id", "handle", "name"],
  });
  const categoryIdByHandle = new Map<string, string>(
    allCategories.map((c: any) => [c.handle, c.id])
  );

  // 11. Original CoreWave Test Products + Real Inventory Levels at Sydney Warehouse
  const { data: existingProducts } = await query.graph({
    entity: "product",
    fields: ["id", "handle", "collection_id", "description", "metadata"],
  });
  const existingProductHandles = new Set(
    existingProducts.map((p: any) => p.handle)
  );
  const existingProductByHandle = new Map<string, any>(
    existingProducts.map((p: any) => [p.handle, p])
  );

  // Idempotently sync collection_id, updated en-AU descriptions, and price-history/spec metadata
  // for existing seeded test SKUs (never mutates non-test merchant products).
  const existingTestProductUpdates = COREWAVE_TEST_PRODUCTS.flatMap((p) => {
    const existing = existingProductByHandle.get(p.handle);
    if (!existing) return [];
    const existingMeta = (existing.metadata ?? {}) as Record<string, unknown>;
    const isSeededTestSku =
      existingMeta.is_test_product === true || p.handle.startsWith("cw-test-");
    if (!isSeededTestSku) return [];

    const targetCollectionId = p.collectionHandle
      ? collectionIdByHandle.get(p.collectionHandle)
      : undefined;
    const needsCollection = Boolean(targetCollectionId && !existing.collection_id);
    const needsDescription = existing.description !== p.description;
    const desiredSpecs = p.specs ?? {};
    const missingSpecOrMeta = Object.entries(desiredSpecs).some(
      ([k, v]) => existingMeta[k] !== v
    );

    if (!needsCollection && !needsDescription && !missingSpecOrMeta) {
      return [];
    }

    return [
      {
        id: existing.id as string,
        ...(needsCollection ? { collection_id: targetCollectionId } : {}),
        ...(needsDescription ? { description: p.description } : {}),
        ...(missingSpecOrMeta
          ? {
              metadata: {
                ...existingMeta,
                brand: p.brand,
                mpn: p.mpn,
                warranty: p.warranty,
                is_test_product: true,
                ...desiredSpecs,
              },
            }
          : {}),
      },
    ];
  });

  if (existingTestProductUpdates.length > 0) {
    await updateProductsWorkflow(container).run({
      input: {
        products: existingTestProductUpdates,
      },
    });
  }

  const productsToSeed = COREWAVE_TEST_PRODUCTS.filter(
    (p) => !existingProductHandles.has(p.handle)
  );

  if (productsToSeed.length > 0) {
    const skuStockTarget = new Map<string, number>();
    for (const p of productsToSeed) {
      for (const v of p.variants) {
        if (v.manageInventory !== false) {
          skuStockTarget.set(v.sku, v.stockQuantity);
        }
      }
    }

    await createProductsWorkflow(container).run({
      input: {
        products: productsToSeed.map((p) => {
          const categoryId = categoryIdByHandle.get(p.categoryHandle);
          const collectionId = p.collectionHandle
            ? collectionIdByHandle.get(p.collectionHandle)
            : undefined;
          const typeId = p.taxExempt
            ? exemptProductType?.id
            : standardProductType?.id;
          const imageUrl = `${backendUrl}/static/${p.imageFile}`;

          return {
            title: p.title,
            handle: p.handle,
            description: p.description,
            weight: p.weight,
            status: ProductStatus.PUBLISHED,
            shipping_profile_id: shippingProfile.id,
            ...(typeId ? { type_id: typeId } : {}),
            ...(collectionId ? { collection_id: collectionId } : {}),
            ...(categoryId ? { category_ids: [categoryId] } : {}),
            thumbnail: imageUrl,
            images: [{ url: imageUrl }],
            metadata: {
              brand: p.brand,
              mpn: p.mpn,
              warranty: p.warranty,
              condition: "new",
              is_test_product: true,
              tax_classification: p.taxExempt ? "GST_EXEMPT" : "GST_STANDARD",
              ...(p.specs ?? {}),
            },
            options: p.options,
            variants: p.variants.map((v) => ({
              title: v.title,
              sku: v.sku,
              options: v.options,
              manage_inventory: v.manageInventory !== false,
              allow_backorder: v.allowBackorder === true,
              metadata: {
                mpn: v.mpn,
                brand: p.brand,
                ...(v.specs ?? {}),
              },
              prices: [
                {
                  amount: v.audPrice,
                  currency_code: "aud",
                },
                {
                  amount: v.usdPrice,
                  currency_code: "usd",
                },
              ],
            })),
            sales_channels: [
              {
                id: defaultSalesChannel.id,
              },
            ],
          };
        }),
      },
    });

    // Attach real inventory levels at Sydney Development Warehouse for managed variants
    const { data: variantsWithInventory } = await query.graph({
      entity: "product_variant",
      fields: [
        "id",
        "sku",
        "manage_inventory",
        "inventory_items.inventory_item_id",
        "inventory_items.inventory.location_levels.id",
      ],
      filters: {
        sku: Array.from(skuStockTarget.keys()),
      },
    });

    const inventoryLevelsToCreate: {
      inventory_item_id: string;
      location_id: string;
      stocked_quantity: number;
    }[] = [];

    for (const variant of variantsWithInventory as any[]) {
      const targetQty = skuStockTarget.get(variant.sku);
      if (targetQty === undefined || !variant.manage_inventory) {
        continue;
      }

      for (const invLink of variant.inventory_items ?? []) {
        const existingLevels = invLink?.inventory?.location_levels ?? [];
        const hasSydneyLevel = existingLevels.some(
          (lvl: any) => lvl.location_id === sydneyWarehouse.id
        );
        if (!hasSydneyLevel && invLink.inventory_item_id) {
          inventoryLevelsToCreate.push({
            inventory_item_id: invLink.inventory_item_id,
            location_id: sydneyWarehouse.id,
            stocked_quantity: targetQty,
          });
        }
      }
    }

    if (inventoryLevelsToCreate.length > 0) {
      await createInventoryLevelsWorkflow(container).run({
        input: {
          inventory_levels: inventoryLevelsToCreate,
        },
      });
    }
  }

  // 12. Optional Local Dev Admin & Default B2B Buyer Seed (only when enabled in local dev)
  if (
    process.env.COREWAVE_SEED_ADMIN === "true" ||
    process.env.NODE_ENV !== "production"
  ) {
    const authService = container.resolve(Modules.AUTH);

    const ensureStaffAccount = async (spec: {
      email: string;
      password: string;
      firstName: string;
      lastName: string;
      role: StaffRole;
    }) => {
      const { data: existingUsers } = await query.graph({
        entity: "user",
        fields: ["id", "email", "metadata"],
        filters: { email: spec.email },
      });

      if (existingUsers.length > 0) {
        const existingUser = existingUsers[0] as any;
        const currentRole = existingUser?.metadata?.role;
        if (currentRole !== spec.role) {
          await updateUsersWorkflow(container).run({
            input: {
              updates: [
                {
                  id: existingUser.id,
                  metadata: {
                    ...(existingUser.metadata ?? {}),
                    role: spec.role,
                  },
                },
              ],
            },
          });
          logger.info(
            `Updated staff user '${spec.email}' metadata.role -> '${spec.role}'.`
          );
        }
        return;
      }

      const { authIdentity, error } = await authService.register("emailpass", {
        body: {
          email: spec.email,
          password: spec.password,
        },
      });

      if (error || !authIdentity) {
        logger.warn(
          `Skipped creating local staff user '${spec.email}': ${
            error ?? "missing auth identity"
          }`
        );
        return;
      }

      await createUserAccountWorkflow(container).run({
        input: {
          authIdentityId: authIdentity.id,
          userData: {
            email: spec.email,
            first_name: spec.firstName,
            last_name: spec.lastName,
            metadata: {
              role: spec.role,
            },
          },
        },
      });
      logger.info(
        `Seeded local CoreWave staff user (${spec.email}) as '${spec.role}'.`
      );
    };

    const staffSeeds = [
      {
        email: (
          process.env.COREWAVE_SEED_ADMIN_EMAIL || "admin@corewave.com.au"
        ).trim(),
        password:
          process.env.COREWAVE_SEED_ADMIN_PASSWORD || "CoreWaveAdmin123!",
        firstName: "CoreWave",
        lastName: "Admin",
        role: "super_admin" as const,
      },
      {
        email: (
          process.env.COREWAVE_SEED_MERCH_EMAIL || "merch@corewave.com.au"
        ).trim(),
        password:
          process.env.COREWAVE_SEED_MERCH_PASSWORD || "CoreWaveMerch123!",
        firstName: "Maya",
        lastName: "Merch",
        role: "merchandiser" as const,
      },
      {
        email: (
          process.env.COREWAVE_SEED_TECH_EMAIL || "tech@corewave.com.au"
        ).trim(),
        password:
          process.env.COREWAVE_SEED_TECH_PASSWORD || "CoreWaveTech123!",
        firstName: "Sam",
        lastName: "Tech",
        role: "fulfillment_technician" as const,
      },
      {
        email: "supplier@corewave.com.au",
        password:
          process.env.COREWAVE_SEED_SUPPLIER_PASSWORD || "CoreWaveSup123!",
        firstName: "Liam",
        lastName: "Supplier",
        role: "supplier_manager" as const,
      },
      {
        email: "purchasing@corewave.com.au",
        password:
          process.env.COREWAVE_SEED_PURCHASING_PASSWORD || "CoreWavePurch123!",
        firstName: "Priya",
        lastName: "Purchasing",
        role: "purchasing_manager" as const,
      },
      {
        email: "inventory@corewave.com.au",
        password:
          process.env.COREWAVE_SEED_INVENTORY_PASSWORD || "CoreWaveInv123!",
        firstName: "Noah",
        lastName: "Inventory",
        role: "inventory_manager" as const,
      },
      {
        email: "finance@corewave.com.au",
        password:
          process.env.COREWAVE_SEED_FINANCE_PASSWORD || "CoreWaveFinance123!",
        firstName: "Elena",
        lastName: "Finance",
        role: "finance_manager" as const,
      },
      {
        email: "support@corewave.com.au",
        password:
          process.env.COREWAVE_SEED_SUPPORT_PASSWORD || "CoreWaveSupport123!",
        firstName: "Samira",
        lastName: "Support",
        role: "support_agent" as const,
      },
      {
        email: "marketing@corewave.com.au",
        password:
          process.env.COREWAVE_SEED_MARKETING_PASSWORD ||
          "CoreWaveMarketing123!",
        firstName: "Maya",
        lastName: "Marketing",
        role: "marketing_manager" as const,
      },
      {
        email: "qc@corewave.com.au",
        password:
          process.env.COREWAVE_SEED_QC_PASSWORD || "CoreWaveQc123!",
        firstName: "Quinn",
        lastName: "QC",
        role: "qc_manager" as const,
      },
      {
        email: "sales@corewave.com.au",
        password:
          process.env.COREWAVE_SEED_SALES_PASSWORD || "CoreWaveSales123!",
        firstName: "Jordan",
        lastName: "Sales",
        role: "sales_manager" as const,
      },
      {
        email: "catalogue@corewave.com.au",
        password:
          process.env.COREWAVE_SEED_CATALOGUE_PASSWORD ||
          "CoreWaveCatalogue123!",
        firstName: "claire",
        lastName: "Catalogue",
        role: "catalogue_manager" as const,
      },
    ];

    for (const staff of staffSeeds) {
      await ensureStaffAccount(staff);
    }

    // Default B2B Storefront Buyer + Company Account
    const buyerEmail = (
      process.env.COREWAVE_SEED_BUYER_EMAIL || "buyer@corewave.com.au"
    ).trim();
    const buyerPassword =
      process.env.COREWAVE_SEED_BUYER_PASSWORD || "CoreWaveBuyer123!";

    const { data: existingBuyers } = await query.graph({
      entity: "customer",
      fields: ["id", "email"],
      filters: { email: buyerEmail },
    });

    if (existingBuyers.length === 0) {
      const { authIdentity: buyerAuth, error: buyerAuthError } =
        await authService.register("emailpass", {
          body: {
            email: buyerEmail,
            password: buyerPassword,
          },
        });

      if (buyerAuthError || !buyerAuth) {
        logger.warn(
          `Skipped creating local B2B buyer '${buyerEmail}': ${buyerAuthError ?? "missing auth identity"}`
        );
      } else {
        const { result: createdCustomer } =
          await createCustomerAccountWorkflow(container).run({
            input: {
              authIdentityId: buyerAuth.id,
              customerData: {
                email: buyerEmail,
                first_name: "Alex",
                last_name: "Chen",
                phone: "+61 400 123 456",
                company_name: "CoreWave Partner IT Pty Ltd",
              },
            },
          });

        const { data: existingCompanies } = await query.graph({
          entity: "company",
          fields: ["id", "email"],
          filters: { email: "procurement@corewave.com.au" },
        });

        let partnerCompanyId = existingCompanies[0]?.id as string | undefined;
        if (!partnerCompanyId) {
          const { result: createdCompanies } = await createCompaniesWorkflow(
            container
          ).run({
            input: [
              {
                name: "CoreWave Partner IT Pty Ltd",
                email: "procurement@corewave.com.au",
                phone: "+61 2 8000 1234",
                address: "Level 8, 100 George St",
                city: "Sydney",
                state: "NSW",
                zip: "2000",
                country: "au",
                logo_url: null,
                currency_code: "aud",
                spending_limit_reset_frequency:
                  ModuleCompanySpendingLimitResetFrequency.MONTHLY,
              },
            ],
          });
          partnerCompanyId = createdCompanies[0]?.id;
        }

        if (partnerCompanyId && createdCustomer?.id) {
          await createEmployeesWorkflow(container).run({
            input: {
              employeeData: {
                company_id: partnerCompanyId,
                customer_id: createdCustomer.id,
                is_admin: true,
                spending_limit: 50000,
              },
              customerId: createdCustomer.id,
            },
          });
        }

        logger.info(
          `Seeded local B2B buyer (${buyerEmail}) under CoreWave Partner IT Pty Ltd.`
        );
      }
    }
  }

  await seedInitialMerchandising(container, collectionIdByHandle);
  await seedInitialSuppliersAndInventoryOps(
    container,
    sydneyWarehouse,
    melbourneWarehouse
  );
  await seedInitialFinanceOps(container);
  await seedInitialPhase104e(container, collectionIdByHandle);

  logger.info(
    `Finished seeding CoreWave Australia-first data (publishable key id: ${publishableApiKey.id}, token: ${publishableApiKey.token ?? "check_medusa_admin"}).`
  );
}
