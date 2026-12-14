import { getAuShippingZone, isClickAndCollectPostcodeEligible } from "./au-shipping-rules";

export type AvailabilityState =
  | "IN_STOCK_FAST"
  | "IN_STOCK_AT_PARTNER"
  | "SUPPLIER_CONFIRMED"
  | "SUPPLIER_PENDING"
  | "PREORDER"
  | "BACKORDER"
  | "NOTIFY_ME"
  | "DISCONTINUED";

export type StorefrontStockTone = "in_stock" | "supplier" | "out_of_stock";

export interface WarehouseLocationStockInput {
  stock_location_id: string;
  location_name: string;
  location_kind: "corewave_hub" | "partner_hub";
  stocked_quantity: number;
  reserved_quantity: number;
  processing_days: number;
  low_stock_threshold: number;
  pickup_enabled: boolean;
  carrier_transit_days_metro?: number;
  carrier_transit_days_regional?: number;
  carrier_transit_days_remote?: number;
}

export interface SupplierStockInput {
  supplier_id: string;
  supplier_name?: string;
  supplier_code?: string;
  supplier_sku?: string;
  supplier_cost?: number;
  supplier_availability: "in_stock" | "limited" | "out_of_stock";
  supplier_eta_days: number | null;
  supplier_status?: "active" | "paused" | "archived";
}

export interface VariantProfileInput {
  condition_category?: "new" | "open_box" | "refurbished";
  open_box_grade?: "A" | "B" | "C" | null;
  refurb_grade?: "A" | "B" | "C" | null;
  condition_note?: string | null;
  warranty_months?: number;
  is_preorder?: boolean;
  is_discontinued?: boolean;
}

export interface ResolveVariantAvailabilityInput {
  variant_id: string;
  sku?: string | null;
  manage_inventory: boolean;
  allow_backorder: boolean;
  locations: WarehouseLocationStockInput[];
  suppliers?: SupplierStockInput[];
  profile?: VariantProfileInput | null;
  postal_code?: string | null;
  country_code?: string | null;
}

export interface LocationNetBreakdown {
  stock_location_id: string;
  location_name: string;
  location_kind: "corewave_hub" | "partner_hub";
  stocked_quantity: number;
  reserved_quantity: number;
  net_quantity: number;
  processing_days: number;
  low_stock_threshold: number;
  is_low_stock: boolean;
  pickup_enabled: boolean;
}

export interface ResolvedVariantAvailability {
  variant_id: string;
  sku: string | null;
  state: AvailabilityState;
  tone: StorefrontStockTone;
  label: string;
  subtext: string;
  can_purchase: boolean;
  pickup_eligible: boolean;
  pickup_location_name: string | null;
  total_stocked: number;
  total_reserved: number;
  total_net_available: number;
  corewave_net_available: number;
  partner_net_available: number;
  dispatch_business_days: number | null;
  carrier_transit_days: number | null;
  estimated_delivery_days: number | null;
  location_processing_days: number;
  supplier_eta_days: number | null;
  best_supplier: {
    supplier_id: string;
    supplier_name: string | null;
    supplier_sku: string | null;
    supplier_availability: string;
    supplier_eta_days: number | null;
  } | null;
  locations: LocationNetBreakdown[];
  low_stock_alerts: Array<{
    stock_location_id: string;
    location_name: string;
    net_quantity: number;
    threshold: number;
  }>;
  condition: {
    condition_category: "new" | "open_box" | "refurbished";
    open_box_grade: "A" | "B" | "C" | null;
    refurb_grade: "A" | "B" | "C" | null;
    condition_note: string | null;
    warranty_months: number;
  };
}

function resolveCarrierTransitDays(
  loc: WarehouseLocationStockInput | undefined,
  postalCode?: string | null,
  countryCode?: string | null
): number {
  const zone = postalCode
    ? getAuShippingZone(postalCode, countryCode || "au")
    : "metro";
  if (zone === "remote") {
    return Math.max(1, loc?.carrier_transit_days_remote ?? 7);
  }
  if (zone === "regional") {
    return Math.max(1, loc?.carrier_transit_days_regional ?? 5);
  }
  return Math.max(1, loc?.carrier_transit_days_metro ?? 2);
}

export function resolveVariantAvailability(
  input: ResolveVariantAvailabilityInput
): ResolvedVariantAvailability {
  const profile = input.profile ?? {};
  const condition = {
    condition_category: profile.condition_category ?? "new",
    open_box_grade: profile.open_box_grade ?? null,
    refurb_grade: profile.refurb_grade ?? null,
    condition_note: profile.condition_note ?? null,
    warranty_months: Number(profile.warranty_months ?? 12),
  };

  const locations: LocationNetBreakdown[] = (input.locations ?? []).map((l) => {
    const stocked = Math.max(0, Math.round(Number(l.stocked_quantity ?? 0)));
    const reserved = Math.max(0, Math.round(Number(l.reserved_quantity ?? 0)));
    const net = Math.max(0, stocked - reserved);
    const threshold = Math.max(0, Math.round(Number(l.low_stock_threshold ?? 5)));
    return {
      stock_location_id: l.stock_location_id,
      location_name: l.location_name,
      location_kind: l.location_kind,
      stocked_quantity: stocked,
      reserved_quantity: reserved,
      net_quantity: net,
      processing_days: Math.max(0, Math.round(Number(l.processing_days ?? 1))),
      low_stock_threshold: threshold,
      is_low_stock: stocked > 0 && net <= threshold,
      pickup_enabled: Boolean(l.pickup_enabled),
    };
  });

  const totalStocked = locations.reduce((acc, l) => acc + l.stocked_quantity, 0);
  const totalReserved = locations.reduce((acc, l) => acc + l.reserved_quantity, 0);
  const totalNet = locations.reduce((acc, l) => acc + l.net_quantity, 0);

  const corewaveLocations = locations.filter(
    (l) => l.location_kind === "corewave_hub"
  );
  const partnerLocations = locations.filter(
    (l) => l.location_kind === "partner_hub"
  );

  const corewaveNet = corewaveLocations.reduce((a, l) => a + l.net_quantity, 0);
  const partnerNet = partnerLocations.reduce((a, l) => a + l.net_quantity, 0);

  const pickupLocation =
    corewaveLocations.find((l) => l.pickup_enabled && l.net_quantity > 0) ??
    locations.find((l) => l.pickup_enabled && l.net_quantity > 0) ??
    null;

  const activeSuppliers = (input.suppliers ?? []).filter(
    (s) => (s.supplier_status ?? "active") === "active"
  );

  const confirmedSuppliers = activeSuppliers
    .filter(
      (s) =>
        (s.supplier_availability === "in_stock" ||
          s.supplier_availability === "limited") &&
        typeof s.supplier_eta_days === "number" &&
        Number.isFinite(s.supplier_eta_days)
    )
    .sort(
      (a, b) =>
        (a.supplier_eta_days ?? Number.MAX_SAFE_INTEGER) -
        (b.supplier_eta_days ?? Number.MAX_SAFE_INTEGER)
    );

  const unknownEtaSuppliers = activeSuppliers.filter(
    (s) =>
      (s.supplier_availability === "in_stock" ||
        s.supplier_availability === "limited") &&
      (s.supplier_eta_days === null || s.supplier_eta_days === undefined)
  );

  const anySupplierFeedRef = activeSuppliers.find(
    (s) => s.supplier_availability !== "out_of_stock"
  );

  const primaryCorewaveLoc = input.locations.find(
    (l) => l.location_kind === "corewave_hub" && l.stocked_quantity - l.reserved_quantity > 0
  ) ?? input.locations.find((l) => l.location_kind === "corewave_hub") ?? input.locations[0];

  const primaryPartnerLoc = input.locations.find(
    (l) => l.location_kind === "partner_hub" && l.stocked_quantity - l.reserved_quantity > 0
  );

  const lowStockAlerts = locations
    .filter((l) => l.is_low_stock)
    .map((l) => ({
      stock_location_id: l.stock_location_id,
      location_name: l.location_name,
      net_quantity: l.net_quantity,
      threshold: l.low_stock_threshold,
    }));

  const postcodePickupEligible = input.postal_code
    ? isClickAndCollectPostcodeEligible(input.postal_code, input.country_code || "au")
    : true;

  // Determine exact state from state machine rules
  let state: AvailabilityState = "NOTIFY_ME";
  let tone: StorefrontStockTone = "out_of_stock";
  let label = "Notify Me";
  let subtext = "Currently out of stock across warehouses and suppliers.";
  let canPurchase = false;
  let dispatchDays: number | null = null;
  let carrierDays: number | null = null;
  let estimatedDeliveryDays: number | null = null;
  let locationProcDays = primaryCorewaveLoc?.processing_days ?? 1;
  let supplierEtaDays: number | null = null;
  let bestSupplier: ResolvedVariantAvailability["best_supplier"] = null;
  let pickupEligible = false;

  if (profile.is_discontinued) {
    state = "DISCONTINUED";
    tone = "out_of_stock";
    label = "Discontinued";
    subtext = "No longer replenished or available for purchase.";
    canPurchase = false;
  } else if (!input.manage_inventory) {
    state = "IN_STOCK_FAST";
    tone = "in_stock";
    label = "In Stock at CoreWave";
    subtext = `Dispatches within ${locationProcDays} business day${
      locationProcDays === 1 ? "" : "s"
    } from ${primaryCorewaveLoc?.location_name || "Sydney Hub"}.`;
    canPurchase = true;
    dispatchDays = locationProcDays;
    carrierDays = resolveCarrierTransitDays(
      primaryCorewaveLoc,
      input.postal_code,
      input.country_code
    );
    estimatedDeliveryDays = dispatchDays + carrierDays;
    pickupEligible = postcodePickupEligible;
  } else if (corewaveNet > 0) {
    state = "IN_STOCK_FAST";
    tone = "in_stock";
    label =
      corewaveNet <= (primaryCorewaveLoc?.low_stock_threshold ?? 5)
        ? `Low Stock (${corewaveNet})`
        : `In Stock at CoreWave (${corewaveNet})`;
    subtext = `Dispatches in ${locationProcDays} business day${
      locationProcDays === 1 ? "" : "s"
    } from ${
      corewaveLocations.find((l) => l.net_quantity > 0)?.location_name ||
      "CoreWave Sydney Hub"
    }.`;
    canPurchase = true;
    dispatchDays = locationProcDays;
    carrierDays = resolveCarrierTransitDays(
      primaryCorewaveLoc,
      input.postal_code,
      input.country_code
    );
    estimatedDeliveryDays = dispatchDays + carrierDays;
    pickupEligible = Boolean(pickupLocation) && postcodePickupEligible;
  } else if (partnerNet > 0) {
    locationProcDays = primaryPartnerLoc?.processing_days ?? 2;
    state = "IN_STOCK_AT_PARTNER";
    tone = "in_stock";
    label = `In Stock at Partner Hub (${partnerNet})`;
    subtext = `Ships from ${
      primaryPartnerLoc?.location_name || "Melbourne Partner Hub"
    }. Dispatches in ${locationProcDays} business days.`;
    canPurchase = true;
    dispatchDays = locationProcDays;
    carrierDays = resolveCarrierTransitDays(
      primaryPartnerLoc,
      input.postal_code,
      input.country_code
    );
    estimatedDeliveryDays = dispatchDays + carrierDays;
    pickupEligible = false;
  } else if (confirmedSuppliers.length > 0) {
    const top = confirmedSuppliers[0];
    supplierEtaDays = Math.max(1, Math.round(top.supplier_eta_days ?? 3));
    locationProcDays = primaryCorewaveLoc?.processing_days ?? 1;
    dispatchDays = locationProcDays + supplierEtaDays;
    carrierDays = resolveCarrierTransitDays(
      primaryCorewaveLoc,
      input.postal_code,
      input.country_code
    );
    estimatedDeliveryDays = dispatchDays + carrierDays;
    state = "SUPPLIER_CONFIRMED";
    tone = "supplier";
    label = `Available at Supplier · Dispatches in ${dispatchDays} business days`;
    subtext = `Sourced from ${
      top.supplier_name || "Australian distributor"
    } (${top.supplier_availability === "limited" ? "limited qty" : "in stock"}): ~${supplierEtaDays}d inbound + ${locationProcDays}d bench processing.`;
    canPurchase = true;
    bestSupplier = {
      supplier_id: top.supplier_id,
      supplier_name: top.supplier_name ?? null,
      supplier_sku: top.supplier_sku ?? null,
      supplier_availability: top.supplier_availability,
      supplier_eta_days: supplierEtaDays,
    };
  } else if (profile.is_preorder && input.allow_backorder) {
    state = "PREORDER";
    tone = "supplier";
    label = "Pre-order";
    subtext = "Reserve allocation ahead of upcoming local arrival.";
    canPurchase = true;
    locationProcDays = primaryCorewaveLoc?.processing_days ?? 1;
  } else if (unknownEtaSuppliers.length > 0 || anySupplierFeedRef) {
    const first = unknownEtaSuppliers[0] ?? anySupplierFeedRef!;
    state = "SUPPLIER_PENDING";
    tone = "supplier";
    label = "Supplier ETA Pending";
    subtext = `Listed with ${
      first.supplier_name || "supplier"
    }; awaiting confirmed inbound ETA.`;
    canPurchase = input.allow_backorder;
    bestSupplier = {
      supplier_id: first.supplier_id,
      supplier_name: first.supplier_name ?? null,
      supplier_sku: first.supplier_sku ?? null,
      supplier_availability: first.supplier_availability,
      supplier_eta_days: first.supplier_eta_days ?? null,
    };
  } else if (input.allow_backorder) {
    state = "BACKORDER";
    tone = "supplier";
    label = "Backorder";
    subtext = "Accepted on backorder; dispatches when replenishment arrives.";
    canPurchase = true;
    locationProcDays = primaryCorewaveLoc?.processing_days ?? 1;
  } else {
    state = "NOTIFY_ME";
    tone = "out_of_stock";
    label = "Out of Stock · Notify Me";
    subtext = "0 units on hand and backorders disabled.";
    canPurchase = false;
  }

  return {
    variant_id: input.variant_id,
    sku: input.sku ?? null,
    state,
    tone,
    label,
    subtext,
    can_purchase: canPurchase,
    pickup_eligible: pickupEligible,
    pickup_location_name: pickupLocation?.location_name ?? null,
    total_stocked: totalStocked,
    total_reserved: totalReserved,
    total_net_available: totalNet,
    corewave_net_available: corewaveNet,
    partner_net_available: partnerNet,
    dispatch_business_days: dispatchDays,
    carrier_transit_days: carrierDays,
    estimated_delivery_days: estimatedDeliveryDays,
    location_processing_days: locationProcDays,
    supplier_eta_days: supplierEtaDays,
    best_supplier: bestSupplier,
    locations,
    low_stock_alerts: lowStockAlerts,
    condition,
  };
}

export interface CartDispatchEtaSummary {
  max_dispatch_business_days: number;
  max_carrier_transit_days: number;
  estimated_delivery_business_days: number;
  pickup_eligible: boolean;
  pickup_ineligible_reason: string | null;
  limiting_state: AvailabilityState;
  promise_label: string;
  items: Array<{
    variant_id: string;
    state: AvailabilityState;
    dispatch_business_days: number | null;
    estimated_delivery_days: number | null;
    pickup_eligible: boolean;
  }>;
}

export function computeCartDispatchEta(
  resolvedItems: ResolvedVariantAvailability[],
  postalCode?: string | null,
  countryCode = "au"
): CartDispatchEtaSummary {
  if (!resolvedItems.length) {
    return {
      max_dispatch_business_days: 1,
      max_carrier_transit_days: 2,
      estimated_delivery_business_days: 3,
      pickup_eligible: postalCode
        ? isClickAndCollectPostcodeEligible(postalCode, countryCode)
        : false,
      pickup_ineligible_reason: null,
      limiting_state: "IN_STOCK_FAST",
      promise_label: "Dispatches in 1 business day",
      items: [],
    };
  }

  let maxDispatch = 1;
  let maxCarrier = 2;
  let maxTotal = 3;
  let limitingState: AvailabilityState = resolvedItems[0].state;
  let allPickupOk = true;
  let pickupIneligibleReason: string | null = null;

  for (const item of resolvedItems) {
    const d = item.dispatch_business_days ?? item.location_processing_days ?? 1;
    const c = item.carrier_transit_days ?? 2;
    const tot = item.estimated_delivery_days ?? d + c;

    if (tot >= maxTotal) {
      maxTotal = tot;
      limitingState = item.state;
    }
    if (d > maxDispatch) maxDispatch = d;
    if (c > maxCarrier) maxCarrier = c;

    if (!item.pickup_eligible) {
      allPickupOk = false;
      if (!pickupIneligibleReason) {
        pickupIneligibleReason =
          item.state === "IN_STOCK_AT_PARTNER"
            ? "Stock located at partner warehouse rather than Sydney pickup hub."
            : item.state.startsWith("SUPPLIER") || item.state === "BACKORDER" || item.state === "PREORDER"
              ? `Requires supplier inbound / restock (${d} business days before dispatch).`
              : "Click & Collect requires Greater Sydney postcode & stock at Sydney Hub.";
      }
    }
  }

  const promiseLabel =
    limitingState === "SUPPLIER_CONFIRMED"
      ? `Supplier sourced · Dispatches in ${maxDispatch} business days`
      : limitingState === "SUPPLIER_PENDING"
        ? "Supplier ETA pending"
        : `Dispatches in ${maxDispatch} business day${maxDispatch === 1 ? "" : "s"} · Est. delivery ${maxTotal} business days`;

  return {
    max_dispatch_business_days: maxDispatch,
    max_carrier_transit_days: maxCarrier,
    estimated_delivery_business_days: maxTotal,
    pickup_eligible: allPickupOk,
    pickup_ineligible_reason: allPickupOk ? null : pickupIneligibleReason,
    limiting_state: limitingState,
    promise_label: promiseLabel,
    items: resolvedItems.map((it) => ({
      variant_id: it.variant_id,
      state: it.state,
      dispatch_business_days: it.dispatch_business_days,
      estimated_delivery_days: it.estimated_delivery_days,
      pickup_eligible: it.pickup_eligible,
    })),
  };
}

export interface BundleLineRequest {
  product_variant_id: string;
  quantity: number;
  bundle_id?: string | null;
  is_bundle_parent?: boolean;
  prebuilt_recipe_id?: string | null;
}

export interface BundleComponentSpec {
  product_variant_id: string;
  qty: number;
}

export interface ExpandedComponentDemand {
  product_variant_id: string;
  quantity: number;
  bundle_id: string | null;
}

/**
 * Expands bundle orders/cart items so component variant stock is reserved & decremented
 * rather than only touching a parent bundle SKU.
 */
export function expandBundleLineRequests(
  items: BundleLineRequest[],
  bundleComponentsById: Record<string, BundleComponentSpec[]>
): ExpandedComponentDemand[] {
  const aggregated = new Map<string, ExpandedComponentDemand>();

  const pushDemand = (
    variantId: string,
    qty: number,
    bundleId: string | null
  ) => {
    if (!variantId || qty <= 0) return;
    const key = `${variantId}::${bundleId ?? ""}`;
    const existing = aggregated.get(key);
    if (existing) {
      existing.quantity += qty;
    } else {
      aggregated.set(key, {
        product_variant_id: variantId,
        quantity: qty,
        bundle_id: bundleId,
      });
    }
  };

  for (const item of items) {
    const qty = Math.max(0, Math.round(item.quantity));
    if (qty <= 0) continue;

    if (
      item.bundle_id &&
      item.is_bundle_parent &&
      bundleComponentsById[item.bundle_id]?.length
    ) {
      for (const comp of bundleComponentsById[item.bundle_id]) {
        pushDemand(
          comp.product_variant_id,
          Math.max(1, Math.round(comp.qty)) * qty,
          item.bundle_id
        );
      }
    } else {
      pushDemand(item.product_variant_id, qty, item.bundle_id ?? null);
    }
  }

  return Array.from(aggregated.values());
}

export function partitionExpiredReservations<
  T extends { id: string; status: string; expires_at: Date | string },
>(reservations: T[], nowMs = Date.now()): { active: T[]; expired: T[] } {
  const active: T[] = [];
  const expired: T[] = [];

  for (const r of reservations) {
    if (r.status !== "active") continue;
    const expMs = new Date(r.expires_at).getTime();
    if (Number.isFinite(expMs) && expMs <= nowMs) {
      expired.push(r);
    } else {
      active.push(r);
    }
  }

  return { active, expired };
}

export function calculateNetAvailableAfterReservations(
  stockedQuantity: number,
  activeReservations: Array<{ cart_id: string; quantity: number }>,
  excludeCartId?: string | null
): number {
  const reservedByOthers = activeReservations
    .filter((r) => !excludeCartId || r.cart_id !== excludeCartId)
    .reduce((sum, r) => sum + Math.max(0, Number(r.quantity ?? 0)), 0);

  return Math.max(0, Math.round(stockedQuantity) - reservedByOthers);
}

export interface AtomicReservationDemandItem {
  product_variant_id: string;
  sku?: string | null;
  title?: string | null;
  quantity: number;
  bundle_id: string | null;
  manage_inventory: boolean;
  allow_backorder: boolean;
  inventory_item_id?: string | null;
  availability: ResolvedVariantAvailability;
  active_reservations: Array<{
    cart_id: string;
    stock_location_id: string;
    quantity: number;
  }>;
}

export interface PlannedStockAllocation {
  product_variant_id: string;
  inventory_item_id: string;
  stock_location_id: string;
  quantity: number;
  bundle_id: string | null;
}

export type AtomicReservationPlanResult =
  | { ok: true; allocations: PlannedStockAllocation[] }
  | { ok: false; failed_variant_id: string; message: string };

/**
 * Validates and allocates reservations across ALL demanded items (including expanded bundle
 * components) strictly before persistence. If any component fails stock checks, zero partial
 * allocations are emitted.
 */
export function planAtomicReservations(
  demanded: AtomicReservationDemandItem[],
  cartId: string
): AtomicReservationPlanResult {
  const allocations: PlannedStockAllocation[] = [];

  for (const demand of demanded) {
    if (!demand.manage_inventory || !demand.inventory_item_id) {
      continue;
    }

    const avail = demand.availability;
    const netTotalAcrossLocations = calculateNetAvailableAfterReservations(
      avail.total_stocked,
      demand.active_reservations,
      cartId
    );

    const isSupplierBacked =
      avail.state === "SUPPLIER_CONFIRMED" ||
      avail.state === "SUPPLIER_PENDING" ||
      avail.state === "PREORDER" ||
      avail.state === "BACKORDER";

    if (
      !avail.can_purchase ||
      (!demand.allow_backorder &&
        !isSupplierBacked &&
        demand.quantity > netTotalAcrossLocations)
    ) {
      return {
        ok: false,
        failed_variant_id: demand.product_variant_id,
        message: `Insufficient available stock for ${demand.sku || demand.title || demand.product_variant_id}: requested ${demand.quantity}, only ${netTotalAcrossLocations} available after active cart reservations.`,
      };
    }

    let remainingToReserve = Math.min(demand.quantity, netTotalAcrossLocations);
    const orderedLocations = [...avail.locations].sort((a, b) => {
      if (a.location_kind === b.location_kind) return b.net_quantity - a.net_quantity;
      return a.location_kind === "corewave_hub" ? -1 : 1;
    });

    for (const loc of orderedLocations) {
      if (remainingToReserve <= 0) break;
      const locOtherReserved = demand.active_reservations
        .filter(
          (r) =>
            r.stock_location_id === loc.stock_location_id && r.cart_id !== cartId
        )
        .reduce((s, r) => s + r.quantity, 0);
      const locNet = Math.max(0, loc.stocked_quantity - locOtherReserved);
      if (locNet <= 0) continue;

      const alloc = Math.min(remainingToReserve, locNet);
      allocations.push({
        product_variant_id: demand.product_variant_id,
        inventory_item_id: demand.inventory_item_id,
        stock_location_id: loc.stock_location_id,
        quantity: alloc,
        bundle_id: demand.bundle_id,
      });
      remainingToReserve -= alloc;
    }
  }

  return { ok: true, allocations };
}

export function parseConditionProfileFromGrade(
  grade: string | null | undefined,
  note?: string | null,
  warrantyMonths?: number | null
): VariantProfileInput & { warranty_months: number } {
  const g = String(grade || "new").toLowerCase();
  const base: VariantProfileInput & { warranty_months: number } = {
    condition_category: "new",
    open_box_grade: null,
    refurb_grade: null,
    condition_note: note?.trim() || null,
    warranty_months: Math.max(0, Math.round(Number(warrantyMonths ?? 12))),
  };

  if (g === "open_box_grade_a") {
    base.condition_category = "open_box";
    base.open_box_grade = "A";
  } else if (g === "open_box_grade_b") {
    base.condition_category = "open_box";
    base.open_box_grade = "B";
  } else if (g === "open_box_grade_c") {
    base.condition_category = "open_box";
    base.open_box_grade = "C";
  } else if (g === "refurb_grade_a") {
    base.condition_category = "refurbished";
    base.refurb_grade = "A";
  } else if (g === "refurb_grade_b") {
    base.condition_category = "refurbished";
    base.refurb_grade = "B";
  }

  return base;
}

export function backfillConditionProfileFromMetadata(
  meta: Record<string, unknown> | null | undefined
): VariantProfileInput & { warranty_months: number } {
  const m = meta ?? {};
  const parsed = parseConditionProfileFromGrade(
    typeof m.condition_grade === "string" ? m.condition_grade : "new",
    typeof m.condition_note === "string" ? m.condition_note : null,
    typeof m.warranty_months === "number"
      ? m.warranty_months
      : typeof m.warranty_months === "string" && /^\d+$/.test(m.warranty_months)
        ? Number(m.warranty_months)
        : 12
  );

  if (typeof m.open_box_grade === "string" && ["A", "B", "C"].includes(m.open_box_grade)) {
    parsed.condition_category = "open_box";
    parsed.open_box_grade = m.open_box_grade as "A" | "B" | "C";
  }
  if (typeof m.refurb_grade === "string" && ["A", "B", "C"].includes(m.refurb_grade)) {
    parsed.condition_category = "refurbished";
    parsed.refurb_grade = m.refurb_grade as "A" | "B" | "C";
  }

  parsed.is_preorder = Boolean(m.preorder);
  parsed.is_discontinued = Boolean(m.discontinued);

  return parsed;
}
