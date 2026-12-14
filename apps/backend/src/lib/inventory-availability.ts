import { MedusaContainer } from "@medusajs/framework";
import {
  ContainerRegistrationKeys,
  MedusaError,
  Modules,
} from "@medusajs/framework/utils";
import { AUDIT_MODULE } from "../modules/audit";
import AuditModuleService from "../modules/audit/service";
import { INVENTORY_OPS_MODULE } from "../modules/inventory-ops";
import {
  ReservationStatus,
  WarehouseLocationKind,
} from "../modules/inventory-ops/models";
import InventoryOpsModuleService from "../modules/inventory-ops/service";
import { MERCHANDISING_MODULE } from "../modules/merchandising";
import MerchandisingModuleService from "../modules/merchandising/service";
import { PREBUILT_MODULE } from "../modules/prebuilt";
import PrebuiltModuleService from "../modules/prebuilt/service";
import { SUPPLIER_MODULE } from "../modules/supplier";
import SupplierModuleService from "../modules/supplier/service";
import {
  AtomicReservationDemandItem,
  BundleComponentSpec,
  BundleLineRequest,
  calculateNetAvailableAfterReservations,
  CartDispatchEtaSummary,
  computeCartDispatchEta,
  expandBundleLineRequests,
  parseConditionProfileFromGrade,
  partitionExpiredReservations,
  planAtomicReservations,
  ResolvedVariantAvailability,
  resolveVariantAvailability,
  SupplierStockInput,
  WarehouseLocationStockInput,
} from "../utils/availability-engine";

const DEFAULT_RESERVATION_TTL_MINUTES = Math.max(
  1,
  Number(process.env.COREWAVE_RESERVATION_TTL_MINUTES || 15)
);

/**
 * Serializes concurrent stock reservation / commit checks per variant using
 * PostgreSQL transactional advisory locks in sorted variant order (deadlock-free).
 */
export async function withVariantInventoryLocks<T>(
  container: MedusaContainer,
  variantIds: string[],
  fn: () => Promise<T>
): Promise<T> {
  const sortedIds = Array.from(
    new Set(variantIds.filter((v): v is string => typeof v === "string" && Boolean(v)))
  ).sort();

  if (sortedIds.length === 0) {
    return fn();
  }

  let pg: any = null;
  try {
    pg = container.resolve(ContainerRegistrationKeys.PG_CONNECTION);
  } catch {
    pg = null;
  }

  if (!pg || typeof pg.transaction !== "function") {
    return fn();
  }

  return pg.transaction(async (trx: any) => {
    for (const vid of sortedIds) {
      await trx.raw("SELECT pg_advisory_xact_lock(hashtext(?))", [
        `cw_inv:${vid}`,
      ]);
    }
    return fn();
  });
}

export async function sweepExpiredReservations(
  container: MedusaContainer
): Promise<number> {
  try {
    const inventoryOps: InventoryOpsModuleService =
      container.resolve(INVENTORY_OPS_MODULE);
    const active = await inventoryOps.listStockReservations({
      status: ReservationStatus.ACTIVE,
    });
    const { expired } = partitionExpiredReservations(active, Date.now());
    if (expired.length === 0) return 0;

    await inventoryOps.updateStockReservations(
      expired.map((r) => ({
        id: r.id,
        status: ReservationStatus.EXPIRED,
      }))
    );
    return expired.length;
  } catch {
    return 0;
  }
}

export async function resolveVariantsAvailabilityFromContainer(
  container: MedusaContainer,
  variantIds: string[],
  options: {
    postalCode?: string | null;
    countryCode?: string | null;
    excludeCartId?: string | null;
  } = {}
): Promise<Record<string, ResolvedVariantAvailability>> {
  const uniqueIds = Array.from(
    new Set(variantIds.filter((v): v is string => typeof v === "string" && Boolean(v)))
  );
  if (uniqueIds.length === 0) return {};

  await sweepExpiredReservations(container);

  const query = container.resolve(ContainerRegistrationKeys.QUERY);
  const inventoryOps: InventoryOpsModuleService =
    container.resolve(INVENTORY_OPS_MODULE);
  const supplierService: SupplierModuleService =
    container.resolve(SUPPLIER_MODULE);

  const [
    { data: variants },
    { data: allLocations },
    warehouseRules,
    activeReservations,
    supplierProducts,
    suppliers,
    profiles,
  ] = await Promise.all([
    query.graph({
      entity: "product_variant",
      fields: [
        "id",
        "sku",
        "manage_inventory",
        "allow_backorder",
        "metadata",
        "inventory_items.inventory_item_id",
        "inventory_items.required_quantity",
        "inventory_items.inventory.location_levels.id",
        "inventory_items.inventory.location_levels.location_id",
        "inventory_items.inventory.location_levels.stocked_quantity",
        "inventory_items.inventory.location_levels.reserved_quantity",
      ],
      filters: { id: uniqueIds },
    }),
    query.graph({
      entity: "stock_location",
      fields: ["id", "name"],
    }),
    inventoryOps.listWarehouseRules({}),
    inventoryOps.listStockReservations({
      product_variant_id: uniqueIds,
      status: ReservationStatus.ACTIVE,
    }),
    supplierService.listSupplierProducts({
      product_variant_id: uniqueIds,
    }),
    supplierService.listSuppliers({}),
    inventoryOps.listVariantInventoryProfiles({
      product_variant_id: uniqueIds,
    }),
  ]);

  const ruleByLocationId = new Map<string, any>(
    warehouseRules.map((r) => [r.stock_location_id, r])
  );
  const supplierById = new Map<string, any>(suppliers.map((s) => [s.id, s]));
  const profileByVariantId = new Map<string, any>(
    profiles.map((p) => [p.product_variant_id, p])
  );

  const result: Record<string, ResolvedVariantAvailability> = {};

  for (const variant of variants as any[]) {
    const varReservations = activeReservations.filter(
      (r) =>
        r.product_variant_id === variant.id &&
        (!options.excludeCartId || r.cart_id !== options.excludeCartId)
    );

    const invLinks = Array.isArray(variant.inventory_items)
      ? variant.inventory_items
      : [];
    const primaryLevels = Array.isArray(invLinks[0]?.inventory?.location_levels)
      ? invLinks[0].inventory.location_levels
      : [];

    const locationInputs: WarehouseLocationStockInput[] = (allLocations as any[]).map(
      (loc) => {
        const rule = ruleByLocationId.get(loc.id);
        const level = primaryLevels.find((lv: any) => lv.location_id === loc.id);
        const stocked = Number(level?.stocked_quantity ?? 0);
        const medusaReserved = Number(level?.reserved_quantity ?? 0);
        const ttlReserved = varReservations
          .filter((r) => r.stock_location_id === loc.id)
          .reduce((sum, r) => sum + Math.max(0, Number(r.quantity ?? 0)), 0);

        const inferredKind: "corewave_hub" | "partner_hub" = rule?.location_kind
          ? rule.location_kind
          : String(loc.name || "").toLowerCase().includes("partner") ||
              String(loc.name || "").toLowerCase().includes("melbourne")
            ? WarehouseLocationKind.PARTNER_HUB
            : WarehouseLocationKind.COREWAVE_HUB;

        return {
          stock_location_id: loc.id,
          location_name: rule?.location_name || loc.name || loc.id,
          location_kind: inferredKind,
          stocked_quantity: stocked,
          reserved_quantity: Math.max(medusaReserved, ttlReserved),
          processing_days:
            rule?.processing_days ??
            (inferredKind === "partner_hub" ? 2 : 1),
          low_stock_threshold: rule?.low_stock_threshold ?? 5,
          pickup_enabled:
            rule?.pickup_enabled ??
            (inferredKind === "corewave_hub" &&
              String(loc.name || "").toLowerCase().includes("sydney")),
          carrier_transit_days_metro: rule?.carrier_transit_days_metro ?? 2,
          carrier_transit_days_regional: rule?.carrier_transit_days_regional ?? 5,
          carrier_transit_days_remote: rule?.carrier_transit_days_remote ?? 7,
        };
      }
    );

    const varSuppliers: SupplierStockInput[] = supplierProducts
      .filter((sp) => sp.product_variant_id === variant.id)
      .map((sp) => {
        const sup = supplierById.get(sp.supplier_id);
        return {
          supplier_id: sp.supplier_id,
          supplier_name: sup?.name,
          supplier_code: sup?.code,
          supplier_sku: sp.supplier_sku,
          supplier_cost: sp.supplier_cost,
          supplier_availability: sp.supplier_availability as any,
          supplier_eta_days: sp.supplier_eta_days ?? sup?.lead_time_days ?? null,
          supplier_status: sup?.status ?? "active",
        };
      });

    const dbProf = profileByVariantId.get(variant.id);
    const meta = (variant.metadata ?? {}) as Record<string, unknown>;
    const metaFallback = parseConditionProfileFromGrade(
      typeof meta.condition_grade === "string" ? meta.condition_grade : "new",
      typeof meta.condition_note === "string" ? meta.condition_note : null,
      typeof meta.warranty_months === "number" ? meta.warranty_months : 12
    );

    result[variant.id] = resolveVariantAvailability({
      variant_id: variant.id,
      sku: variant.sku ?? null,
      manage_inventory: variant.manage_inventory !== false,
      allow_backorder: variant.allow_backorder === true,
      locations: locationInputs,
      suppliers: varSuppliers,
      profile: dbProf
        ? {
            condition_category: dbProf.condition_category,
            open_box_grade: dbProf.open_box_grade,
            refurb_grade: dbProf.refurb_grade,
            condition_note: dbProf.condition_note,
            warranty_months: dbProf.warranty_months,
            is_preorder: dbProf.is_preorder,
            is_discontinued: dbProf.is_discontinued,
          }
        : {
            ...metaFallback,
            is_preorder: Boolean(meta.preorder),
            is_discontinued: Boolean(meta.discontinued),
          },
      postal_code: options.postalCode,
      country_code: options.countryCode,
    });
  }

  return result;
}

async function loadBundleMapForRequests(
  container: MedusaContainer,
  requests: BundleLineRequest[]
): Promise<{
  bundleMap: Record<string, BundleComponentSpec[]>;
  normalizedRequests: BundleLineRequest[];
}> {
  const bundleIds = Array.from(
    new Set(
      requests
        .map((r) => r.bundle_id)
        .filter((id): id is string => typeof id === "string" && Boolean(id))
    )
  );

  const map: Record<string, BundleComponentSpec[]> = {};
  if (bundleIds.length > 0) {
    const merchandisingService: MerchandisingModuleService = container.resolve(
      MERCHANDISING_MODULE
    );
    const items = await merchandisingService.listBundleItems({
      bundle_id: bundleIds,
    });

    for (const item of items) {
      if (!map[item.bundle_id]) map[item.bundle_id] = [];
      map[item.bundle_id].push({
        product_variant_id: item.product_variant_id,
        qty: item.qty,
      });
    }
  }

  // Also expand any PrebuiltRecipe variants (BOM items) atomically via the exact same path
  const prebuiltService: PrebuiltModuleService =
    container.resolve(PREBUILT_MODULE);
  const query = container.resolve(ContainerRegistrationKeys.QUERY);
  const variantIds = Array.from(
    new Set(requests.map((r) => r.product_variant_id).filter(Boolean))
  );
  const prebuiltIdByVariant = new Map<string, string>();
  if (variantIds.length > 0) {
    const { data: variants } = await query
      .graph({
        entity: "product_variant",
        fields: ["id", "metadata"],
        filters: { id: variantIds },
      })
      .catch(() => ({ data: [] }));
    for (const v of (variants ?? []) as any[]) {
      const rid = v?.metadata?.prebuilt_recipe_id;
      if (typeof rid === "string" && rid) {
        prebuiltIdByVariant.set(v.id, rid);
      }
    }
  }

  const recipeIds = Array.from(
    new Set(
      [
        ...requests.map((r) => r.prebuilt_recipe_id).filter(Boolean),
        ...Array.from(prebuiltIdByVariant.values()),
      ].filter((id): id is string => typeof id === "string" && Boolean(id))
    )
  );

  if (recipeIds.length > 0) {
    const prebuiltItems = await prebuiltService.listPrebuiltItems({
      recipe_id: recipeIds,
    });
    for (const pItem of prebuiltItems) {
      if (pItem.required === false) continue;
      const syntheticKey = `prebuilt:${pItem.recipe_id}`;
      if (!map[syntheticKey]) map[syntheticKey] = [];
      map[syntheticKey].push({
        product_variant_id: pItem.product_variant_id,
        qty: pItem.qty,
      });
    }
  }

  const normalizedRequests: BundleLineRequest[] = requests.map((req) => {
    const rid =
      req.prebuilt_recipe_id ||
      prebuiltIdByVariant.get(req.product_variant_id) ||
      null;
    if (rid && map[`prebuilt:${rid}`]?.length) {
      return {
        ...req,
        bundle_id: `prebuilt:${rid}`,
        is_bundle_parent: true,
        prebuilt_recipe_id: rid,
      };
    }
    return req;
  });

  return { bundleMap: map, normalizedRequests };
}

/**
 * Reserves stock with TTL for all requested cart line items (expanding bundles into component demand).
 * Throws MedusaError(NOT_ALLOWED) if any strict-stock item lacks net available units across hubs.
 */
export async function reserveCartInventory(
  container: MedusaContainer,
  cartId: string,
  lineRequests: BundleLineRequest[],
  options: {
    ttlSeconds?: number;
  } = {}
): Promise<{
  reservations: any[];
  dispatchEta: CartDispatchEtaSummary;
}> {
  const inventoryOps: InventoryOpsModuleService =
    container.resolve(INVENTORY_OPS_MODULE);
  const query = container.resolve(ContainerRegistrationKeys.QUERY);

  const { bundleMap, normalizedRequests } = await loadBundleMapForRequests(
    container,
    lineRequests
  );
  const demanded = expandBundleLineRequests(normalizedRequests, bundleMap);

  if (demanded.length === 0) {
    return {
      reservations: [],
      dispatchEta: computeCartDispatchEta([]),
    };
  }

  const variantIds = Array.from(new Set(demanded.map((d) => d.product_variant_id)));

  return withVariantInventoryLocks(container, variantIds, async () => {
    await sweepExpiredReservations(container);

    const availabilityByVariant = await resolveVariantsAvailabilityFromContainer(
      container,
      variantIds,
      { excludeCartId: cartId }
    );

    const { data: variants } = await query.graph({
      entity: "product_variant",
      fields: ["id", "title", "sku", "manage_inventory", "allow_backorder", "inventory_items.inventory_item_id"],
      filters: { id: variantIds },
    });
    const variantById = new Map<string, any>(
      (variants as any[]).map((v) => [v.id, v])
    );

    // Check active non-cart reservations directly by variant under advisory lock
    const existingAllActive = await inventoryOps.listStockReservations({
      product_variant_id: variantIds,
      status: ReservationStatus.ACTIVE,
    });

    const ttlMs =
      typeof options.ttlSeconds === "number" && options.ttlSeconds > 0
        ? options.ttlSeconds * 1000
        : DEFAULT_RESERVATION_TTL_MINUTES * 60 * 1000;
    const expiresAt = new Date(Date.now() + ttlMs);

    const demandItems: AtomicReservationDemandItem[] = [];
    for (const demand of demanded) {
      const avail = availabilityByVariant[demand.product_variant_id];
      const variant = variantById.get(demand.product_variant_id);
      if (!avail || !variant) continue;

      demandItems.push({
        product_variant_id: demand.product_variant_id,
        sku: variant.sku ?? null,
        title: variant.title ?? null,
        quantity: demand.quantity,
        bundle_id: demand.bundle_id,
        manage_inventory: variant.manage_inventory !== false,
        allow_backorder: variant.allow_backorder === true,
        inventory_item_id: variant.inventory_items?.[0]?.inventory_item_id ?? null,
        availability: avail,
        active_reservations: existingAllActive.filter(
          (r) => r.product_variant_id === demand.product_variant_id
        ),
      });
    }

    const plan = planAtomicReservations(demandItems, cartId);
    if (!plan.ok) {
      throw new MedusaError(MedusaError.Types.NOT_ALLOWED, plan.message);
    }

    const reservationsToCreate = plan.allocations.map((alloc) => ({
      cart_id: cartId,
      ...alloc,
      status: ReservationStatus.ACTIVE,
      expires_at: expiresAt,
    }));

    // Replace current cart's existing active reservations atomically
    const previousForCart = await inventoryOps.listStockReservations({
      cart_id: cartId,
      status: ReservationStatus.ACTIVE,
    });
    if (previousForCart.length > 0) {
      await inventoryOps.updateStockReservations(
        previousForCart.map((r) => ({
          id: r.id,
          status: ReservationStatus.RELEASED,
        }))
      );
    }

    const created =
      reservationsToCreate.length > 0
        ? await inventoryOps.createStockReservations(reservationsToCreate)
        : [];

    const resolvedList = demanded
      .map((d) => availabilityByVariant[d.product_variant_id])
      .filter(Boolean);

    return {
      reservations: Array.isArray(created) ? created : [created],
      dispatchEta: computeCartDispatchEta(resolvedList),
    };
  });
}

export async function releaseCartReservations(
  container: MedusaContainer,
  cartId: string
): Promise<number> {
  const inventoryOps: InventoryOpsModuleService =
    container.resolve(INVENTORY_OPS_MODULE);
  const existing = await inventoryOps.listStockReservations({
    cart_id: cartId,
    status: ReservationStatus.ACTIVE,
  });
  if (!existing.length) return 0;

  await inventoryOps.updateStockReservations(
    existing.map((r) => ({
      id: r.id,
      status: ReservationStatus.RELEASED,
    }))
  );
  return existing.length;
}

/**
 * Converts cart reservations (or raw order line items + bundle components) into actual
 * inventory decrements at target locations on order.placed, writing immutable audit rows.
 */
export async function commitOrderInventory(
  container: MedusaContainer,
  orderId: string
): Promise<void> {
  const query = container.resolve(ContainerRegistrationKeys.QUERY);
  const inventoryOps: InventoryOpsModuleService =
    container.resolve(INVENTORY_OPS_MODULE);
  const inventoryService = container.resolve(Modules.INVENTORY) as any;
  const auditService: AuditModuleService = container.resolve(AUDIT_MODULE);

  const {
    data: [order],
  } = await query.graph({
    entity: "order",
    fields: [
      "id",
      "display_id",
      "cart.id",
      "items.id",
      "items.variant_id",
      "items.quantity",
      "items.metadata",
    ],
    filters: { id: orderId },
  });

  if (!order) return;

  // Idempotency guard: if order already committed reservations, do not decrement twice
  const alreadyCommitted = await inventoryOps.listStockReservations({
    order_id: order.id,
    status: ReservationStatus.COMMITTED,
  });
  if (alreadyCommitted.length > 0) {
    return;
  }

  let deductions: Array<{
    reservation_id?: string;
    product_variant_id: string;
    inventory_item_id: string;
    stock_location_id: string;
    quantity: number;
    bundle_id: string | null;
  }> = [];

  const resolvedOrderCartId: string | null =
    (order as any)?.cart?.id ?? (order as any)?.cart_id ?? null;

  if (resolvedOrderCartId) {
    const cartActive = await inventoryOps.listStockReservations({
      cart_id: resolvedOrderCartId,
      status: ReservationStatus.ACTIVE,
    });
    if (cartActive.length > 0) {
      deductions = cartActive.map((r) => ({
        reservation_id: r.id,
        product_variant_id: r.product_variant_id,
        inventory_item_id: r.inventory_item_id,
        stock_location_id: r.stock_location_id,
        quantity: r.quantity,
        bundle_id: r.bundle_id ?? null,
      }));
    }
  }

  // Fallback for orders placed without pre-existing reservations (or direct API bundles)
  if (deductions.length === 0 && Array.isArray((order as any).items)) {
    const requests: BundleLineRequest[] = (order as any).items
      .filter((it: any) => Boolean(it?.variant_id))
      .map((it: any) => ({
        product_variant_id: it.variant_id,
        quantity: Number(it.quantity ?? 1),
        bundle_id:
          typeof it.metadata?.bundle_id === "string"
            ? it.metadata.bundle_id
            : null,
        is_bundle_parent: Boolean(it.metadata?.is_bundle_parent),
      }));

    const { bundleMap, normalizedRequests } = await loadBundleMapForRequests(
      container,
      requests
    );
    const expanded = expandBundleLineRequests(normalizedRequests, bundleMap);
    const varIds = expanded.map((e) => e.product_variant_id);
    if (varIds.length > 0) {
      const availMap = await resolveVariantsAvailabilityFromContainer(
        container,
        varIds
      );
      const { data: variants } = await query.graph({
        entity: "product_variant",
        fields: ["id", "manage_inventory", "inventory_items.inventory_item_id"],
        filters: { id: varIds },
      });
      const invByVar = new Map<string, string>();
      for (const v of variants as any[]) {
        if (v.manage_inventory !== false && v.inventory_items?.[0]?.inventory_item_id) {
          invByVar.set(v.id, v.inventory_items[0].inventory_item_id);
        }
      }

      for (const exp of expanded) {
        const invId = invByVar.get(exp.product_variant_id);
        const avail = availMap[exp.product_variant_id];
        if (!invId || !avail) continue;

        let remaining = exp.quantity;
        const orderedLocs = [...avail.locations].sort((a, b) => {
          if (a.location_kind === b.location_kind) return b.stocked_quantity - a.stocked_quantity;
          return a.location_kind === "corewave_hub" ? -1 : 1;
        });

        for (const loc of orderedLocs) {
          if (remaining <= 0) break;
          if (loc.stocked_quantity <= 0) continue;
          const take = Math.min(remaining, loc.stocked_quantity);
          deductions.push({
            product_variant_id: exp.product_variant_id,
            inventory_item_id: invId,
            stock_location_id: loc.stock_location_id,
            quantity: take,
            bundle_id: exp.bundle_id,
          });
          remaining -= take;
        }
      }
    }
  }

  const lockVariantIds = Array.from(
    new Set(deductions.map((d) => d.product_variant_id).filter(Boolean))
  );

  await withVariantInventoryLocks(container, lockVariantIds, async () => {
    const doubleCheckCommitted = await inventoryOps.listStockReservations({
      order_id: order.id,
      status: ReservationStatus.COMMITTED,
    });
    if (doubleCheckCommitted.length > 0) {
      return;
    }

    for (const ded of deductions) {
      const levels = await inventoryService.listInventoryLevels({
        inventory_item_id: ded.inventory_item_id,
        location_id: ded.stock_location_id,
      });
      const currentLevel = levels?.[0];
      const beforeQty = Number(currentLevel?.stocked_quantity ?? 0);
      const decrement = Math.min(Math.max(0, beforeQty), ded.quantity);
      if (decrement > 0) {
        await inventoryService.adjustInventory(
          ded.inventory_item_id,
          ded.stock_location_id,
          -decrement
        );
      }
      const afterQty = Math.max(0, beforeQty - decrement);

      if (ded.reservation_id) {
        await inventoryOps.updateStockReservations({
          id: ded.reservation_id,
          status: ReservationStatus.COMMITTED,
          order_id: order.id,
        });
      } else {
        await inventoryOps.createStockReservations({
          cart_id: resolvedOrderCartId || `direct_${order.id}`,
          order_id: order.id,
          product_variant_id: ded.product_variant_id,
          inventory_item_id: ded.inventory_item_id,
          stock_location_id: ded.stock_location_id,
          quantity: ded.quantity,
          status: ReservationStatus.COMMITTED,
          expires_at: new Date(),
          bundle_id: ded.bundle_id,
        });
      }

      await auditService.record({
        actor_id: "system",
        actor_email: null,
        actor_role: "system",
        action: "inventory.committed",
        resource_type: "inventory_item",
        resource_id: ded.inventory_item_id,
        before: {
          inventory_item_id: ded.inventory_item_id,
          stock_location_id: ded.stock_location_id,
          product_variant_id: ded.product_variant_id,
          stocked_quantity: beforeQty,
        },
        after: {
          inventory_item_id: ded.inventory_item_id,
          stock_location_id: ded.stock_location_id,
          product_variant_id: ded.product_variant_id,
          stocked_quantity: afterQty,
          order_id: order.id,
          bundle_id: ded.bundle_id,
          delta: -decrement,
        },
        ip: null,
        user_agent: "order-inventory-subscriber",
        request_id: `evt:order.placed:inv:${order.id}:${ded.product_variant_id}:${ded.stock_location_id}`,
      });
    }
  });
}
