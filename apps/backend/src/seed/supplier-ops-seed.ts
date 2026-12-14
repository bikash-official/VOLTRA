import { MedusaContainer } from "@medusajs/framework";
import {
  ContainerRegistrationKeys,
  Modules,
} from "@medusajs/framework/utils";
import { createInventoryLevelsWorkflow } from "@medusajs/medusa/core-flows";
import { INVENTORY_OPS_MODULE } from "../modules/inventory-ops";
import {
  ConditionCategory,
  WarehouseLocationKind,
} from "../modules/inventory-ops/models";
import InventoryOpsModuleService from "../modules/inventory-ops/service";
import { SUPPLIER_MODULE } from "../modules/supplier";
import {
  SupplierAvailability,
  SupplierStatus,
} from "../modules/supplier/models";
import SupplierModuleService from "../modules/supplier/service";
import { DEFAULT_SYDNEY_PICKUP_POSTCODE_RANGES } from "../utils/au-shipping-rules";
import { backfillConditionProfileFromMetadata } from "../utils/availability-engine";

export const MELBOURNE_PARTNER_HUB_NAME =
  "Melbourne Partner Hub (Dev Placeholder)";

const PARTNER_STOCK_OVERRIDES: Record<string, number> = {
  "CW-CPU-NX8-BOX": 8,
  "CW-GPU-APX16-GR": 5,
  "CW-GPU-APX16-WH": 4,
  "CW-MB-B650M-PRO": 6,
  "CW-RAM-VLT32-BK": 10,
  "CW-SSD-PULSE-2TB": 9,
  "CW-MON-34QD-SL": 7, // Stocked ONLY at Melbourne Partner Hub (0 in Sydney -> IN_STOCK_AT_PARTNER)
  "CW-PSU-850G-AU": 5,
};

export async function seedInitialSuppliersAndInventoryOps(
  container: MedusaContainer,
  sydneyWarehouse: { id: string; name?: string },
  melbourneWarehouse: { id: string; name?: string }
): Promise<void> {
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER);
  const query = container.resolve(ContainerRegistrationKeys.QUERY);
  const inventoryOps: InventoryOpsModuleService =
    container.resolve(INVENTORY_OPS_MODULE);
  const supplierService: SupplierModuleService =
    container.resolve(SUPPLIER_MODULE);
  const link = container.resolve(ContainerRegistrationKeys.LINK);

  // 1. Seed WarehouseRule rows for Sydney Hub & Melbourne Partner Hub
  const rulesSpec = [
    {
      stock_location_id: sydneyWarehouse.id,
      location_name: sydneyWarehouse.name || "Sydney Development Warehouse (Test)",
      location_kind: WarehouseLocationKind.COREWAVE_HUB,
      processing_days: 1,
      low_stock_threshold: 5,
      pickup_enabled: true,
      pickup_postcodes: DEFAULT_SYDNEY_PICKUP_POSTCODE_RANGES.map(
        ([min, max]) => `${min}-${max}`
      ),
      carrier_transit_days_metro: 2,
      carrier_transit_days_regional: 5,
      carrier_transit_days_remote: 7,
    },
    {
      stock_location_id: melbourneWarehouse.id,
      location_name:
        melbourneWarehouse.name || MELBOURNE_PARTNER_HUB_NAME,
      location_kind: WarehouseLocationKind.PARTNER_HUB,
      processing_days: 2,
      low_stock_threshold: 3,
      pickup_enabled: false,
      pickup_postcodes: null,
      carrier_transit_days_metro: 2,
      carrier_transit_days_regional: 4,
      carrier_transit_days_remote: 7,
    },
  ];

  for (const spec of rulesSpec) {
    const [existing] = await inventoryOps.listWarehouseRules({
      stock_location_id: spec.stock_location_id,
    });
    if (!existing) {
      await inventoryOps.createWarehouseRules(spec as any);
    }
  }

  // 2. Seed Melbourne Partner Hub InventoryLevels across partner SKUs (so multi-warehouse stock is real)
  const partnerSkus = Object.keys(PARTNER_STOCK_OVERRIDES);
  const { data: allVariants } = await query.graph({
    entity: "product_variant",
    fields: [
      "id",
      "sku",
      "title",
      "manage_inventory",
      "metadata",
      "inventory_items.inventory_item_id",
      "inventory_items.inventory.location_levels.id",
      "inventory_items.inventory.location_levels.location_id",
    ],
  });

  const variantBySku = new Map<string, any>();
  for (const v of allVariants as any[]) {
    if (v.sku) variantBySku.set(v.sku, v);
  }

  const levelsToCreate: Array<{
    inventory_item_id: string;
    location_id: string;
    stocked_quantity: number;
  }> = [];

  for (const sku of partnerSkus) {
    const v = variantBySku.get(sku);
    if (!v || v.manage_inventory === false) continue;
    const invLink = v.inventory_items?.[0];
    const existingLevels = invLink?.inventory?.location_levels ?? [];
    const hasMelb = existingLevels.some(
      (lv: any) => lv.location_id === melbourneWarehouse.id
    );
    if (!hasMelb && invLink?.inventory_item_id) {
      levelsToCreate.push({
        inventory_item_id: invLink.inventory_item_id,
        location_id: melbourneWarehouse.id,
        stocked_quantity: PARTNER_STOCK_OVERRIDES[sku],
      });
    }
  }

  if (levelsToCreate.length > 0) {
    await createInventoryLevelsWorkflow(container).run({
      input: {
        inventory_levels: levelsToCreate,
      },
    });
    logger.info(
      `Seeded ${levelsToCreate.length} Melbourne Partner Hub inventory levels.`
    );
  }

  // 3. Seed VariantInventoryProfile rows (promoting metadata onto queryable indexed columns)
  for (const v of allVariants as any[]) {
    const [existingProf] = await inventoryOps.listVariantInventoryProfiles({
      product_variant_id: v.id,
    });
    if (!existingProf) {
      const parsed = backfillConditionProfileFromMetadata(v.metadata);
      await inventoryOps.createVariantInventoryProfiles({
        product_variant_id: v.id,
        inventory_item_id: v.inventory_items?.[0]?.inventory_item_id ?? null,
        condition_category:
          parsed.condition_category === "open_box"
            ? ConditionCategory.OPEN_BOX
            : parsed.condition_category === "refurbished"
              ? ConditionCategory.REFURBISHED
              : ConditionCategory.NEW,
        open_box_grade: (parsed.open_box_grade as any) ?? null,
        refurb_grade: (parsed.refurb_grade as any) ?? null,
        condition_note: parsed.condition_note ?? null,
        warranty_months: parsed.warranty_months,
        is_preorder: Boolean(parsed.is_preorder),
        is_discontinued: Boolean(parsed.is_discontinued),
      });
    }
  }

  // 4. Seed Development Suppliers & SupplierProducts
  const supplierSpecs = [
    {
      name: "Synnex Australia (Dev Stub)",
      code: "CW-SUP-SYN",
      contacts: {
        email: "edi-stub@synnex-dev.corewave.example",
        phone: "+61 2 9000 1100",
        account_manager: "Local Dev Adapter",
      },
      currency: "aud",
      lead_time_days: 3,
      status: SupplierStatus.ACTIVE,
      api_adapter: "dev_stub",
    },
    {
      name: "Ingram Micro AU (Dev Stub)",
      code: "CW-SUP-ING",
      contacts: {
        email: "edi-stub@ingram-dev.corewave.example",
        phone: "+61 3 9000 2200",
        account_manager: "Local Dev Adapter",
      },
      currency: "aud",
      lead_time_days: 4,
      status: SupplierStatus.ACTIVE,
      api_adapter: "dev_stub",
    },
  ];

  const supplierByCode = new Map<string, any>();
  for (const spec of supplierSpecs) {
    const [existing] = await supplierService.listSuppliers({ code: spec.code });
    if (existing) {
      supplierByCode.set(spec.code, existing);
    } else {
      const created = await supplierService.createSuppliers(spec);
      supplierByCode.set(spec.code, created);
    }
  }

  const synnex = supplierByCode.get("CW-SUP-SYN");
  const ingram = supplierByCode.get("CW-SUP-ING");

  const supplierCatalogLinks = [
    {
      supplier: synnex,
      sku: "CW-MON-PV32-SUP", // 0 local stock -> SUPPLIER_CONFIRMED (1d Sydney + 4d supplier = 5 business days)
      supplier_sku: "SYN-PV32-OLED",
      supplier_cost: 1120,
      supplier_availability: SupplierAvailability.IN_STOCK,
      supplier_eta_days: 4,
    },
    {
      supplier: synnex,
      sku: "CW-GPU-APX16-GR",
      supplier_sku: "SYN-APX16-GR",
      supplier_cost: 960,
      supplier_availability: SupplierAvailability.IN_STOCK,
      supplier_eta_days: 3,
    },
    {
      supplier: synnex,
      sku: "CW-GPU-APX16-WH",
      supplier_sku: "SYN-APX16-WH",
      supplier_cost: 980,
      supplier_availability: SupplierAvailability.LIMITED,
      supplier_eta_days: 4,
    },
    {
      supplier: ingram,
      sku: "CW-CPU-NX8-BOX",
      supplier_sku: "ING-NX8-BOX",
      supplier_cost: 410,
      supplier_availability: SupplierAvailability.IN_STOCK,
      supplier_eta_days: 3,
    },
    {
      supplier: ingram,
      sku: "CW-MB-B650M-PRO",
      supplier_sku: "ING-B650M-PRO",
      supplier_cost: 215,
      supplier_availability: SupplierAvailability.IN_STOCK,
      supplier_eta_days: 4,
    },
    {
      supplier: ingram,
      sku: "CW-SSD-PULSE-2TB",
      supplier_sku: "ING-SSD-2TB",
      supplier_cost: 195,
      supplier_availability: SupplierAvailability.IN_STOCK,
      supplier_eta_days: 3,
    },
    {
      supplier: synnex,
      sku: "CW-HDD-VNAS-12TB", // 0 local + out_of_stock at supplier -> stays NOTIFY_ME!
      supplier_sku: "SYN-VNAS-12T",
      supplier_cost: 340,
      supplier_availability: SupplierAvailability.OUT_OF_STOCK,
      supplier_eta_days: null,
    },
  ];

  for (const item of supplierCatalogLinks) {
    const variant = variantBySku.get(item.sku);
    if (!variant || !item.supplier) continue;

    const [existing] = await supplierService.listSupplierProducts({
      supplier_id: item.supplier.id,
      product_variant_id: variant.id,
    });
    if (!existing) {
      const created = await supplierService.createSupplierProducts({
        supplier_id: item.supplier.id,
        product_variant_id: variant.id,
        supplier_sku: item.supplier_sku,
        supplier_cost: item.supplier_cost,
        supplier_availability: item.supplier_availability,
        supplier_eta_days: item.supplier_eta_days,
        last_feed_sync_at: new Date(),
        is_dev_stub: true,
      });
      await link
        .create({
          [Modules.PRODUCT]: { product_variant_id: variant.id },
          [SUPPLIER_MODULE]: { supplier_product_id: created.id },
        })
        .catch(() => undefined);
    }
  }

  logger.info(
    "Seeded CoreWave warehouses, availability profiles, and dev-stub supplier catalogs."
  );
}
