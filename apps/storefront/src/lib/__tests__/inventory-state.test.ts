import assert from "node:assert/strict";
import test from "node:test";
import { resolveCustomerCompanyRole } from "../../../../backend/src/api/middlewares/ensure-role";
import { normalizeStaffRole, STAFF_ROLES } from "../../../../backend/src/lib/rbac";
import {
  backfillConditionProfileFromMetadata,
  calculateNetAvailableAfterReservations,
  computeCartDispatchEta,
  expandBundleLineRequests,
  partitionExpiredReservations,
  planAtomicReservations,
  resolveVariantAvailability,
  WarehouseLocationStockInput,
} from "../../../../backend/src/utils/availability-engine";

const sydneyEmpty: WarehouseLocationStockInput = {
  stock_location_id: "loc_syd",
  location_name: "Sydney Development Warehouse (Test)",
  location_kind: "corewave_hub",
  stocked_quantity: 0,
  reserved_quantity: 0,
  processing_days: 1,
  low_stock_threshold: 5,
  pickup_enabled: true,
  carrier_transit_days_metro: 2,
  carrier_transit_days_regional: 5,
  carrier_transit_days_remote: 7,
};

const melbEmpty: WarehouseLocationStockInput = {
  stock_location_id: "loc_mel",
  location_name: "Melbourne Partner Hub (Dev Placeholder)",
  location_kind: "partner_hub",
  stocked_quantity: 0,
  reserved_quantity: 0,
  processing_days: 2,
  low_stock_threshold: 3,
  pickup_enabled: false,
  carrier_transit_days_metro: 2,
  carrier_transit_days_regional: 4,
  carrier_transit_days_remote: 7,
};

test("resolveVariantAvailability resolves all 8 availability states accurately", () => {
  // 1. IN_STOCK_FAST
  const fast = resolveVariantAvailability({
    variant_id: "v_fast",
    manage_inventory: true,
    allow_backorder: false,
    locations: [{ ...sydneyEmpty, stocked_quantity: 12 }, melbEmpty],
    postal_code: "2000",
  });
  assert.equal(fast.state, "IN_STOCK_FAST");
  assert.equal(fast.pickup_eligible, true);
  assert.equal(fast.dispatch_business_days, 1);

  // 2. IN_STOCK_AT_PARTNER
  const partner = resolveVariantAvailability({
    variant_id: "v_partner",
    manage_inventory: true,
    allow_backorder: false,
    locations: [sydneyEmpty, { ...melbEmpty, stocked_quantity: 7 }],
    postal_code: "2000",
  });
  assert.equal(partner.state, "IN_STOCK_AT_PARTNER");
  assert.equal(partner.pickup_eligible, false);
  assert.equal(partner.dispatch_business_days, 2);

  // 3. SUPPLIER_CONFIRMED
  const supConfirmed = resolveVariantAvailability({
    variant_id: "v_sup_ok",
    manage_inventory: true,
    allow_backorder: false,
    locations: [sydneyEmpty, melbEmpty],
    suppliers: [
      {
        supplier_id: "sup_1",
        supplier_name: "Synnex Dev Stub",
        supplier_availability: "in_stock",
        supplier_eta_days: 4,
      },
    ],
    postal_code: "2000",
  });
  assert.equal(supConfirmed.state, "SUPPLIER_CONFIRMED");
  assert.equal(supConfirmed.dispatch_business_days, 5); // 1d Sydney processing + 4d supplier ETA
  assert.equal(supConfirmed.estimated_delivery_days, 7); // + 2d metro carrier
  assert.equal(supConfirmed.pickup_eligible, false);
  assert.match(supConfirmed.label, /Dispatches in 5 business days/);

  // 4. SUPPLIER_PENDING
  const supPending = resolveVariantAvailability({
    variant_id: "v_sup_pend",
    manage_inventory: true,
    allow_backorder: true,
    locations: [sydneyEmpty, melbEmpty],
    suppliers: [
      {
        supplier_id: "sup_1",
        supplier_availability: "limited",
        supplier_eta_days: null,
      },
    ],
  });
  assert.equal(supPending.state, "SUPPLIER_PENDING");

  // 5. PREORDER
  const preorder = resolveVariantAvailability({
    variant_id: "v_pre",
    manage_inventory: true,
    allow_backorder: true,
    locations: [sydneyEmpty, melbEmpty],
    profile: { is_preorder: true },
  });
  assert.equal(preorder.state, "PREORDER");

  // 6. BACKORDER
  const backorder = resolveVariantAvailability({
    variant_id: "v_back",
    manage_inventory: true,
    allow_backorder: true,
    locations: [sydneyEmpty, melbEmpty],
  });
  assert.equal(backorder.state, "BACKORDER");

  // 7. NOTIFY_ME
  const notify = resolveVariantAvailability({
    variant_id: "v_notify",
    manage_inventory: true,
    allow_backorder: false,
    locations: [sydneyEmpty, melbEmpty],
  });
  assert.equal(notify.state, "NOTIFY_ME");
  assert.equal(notify.can_purchase, false);

  // 8. DISCONTINUED
  const discontinued = resolveVariantAvailability({
    variant_id: "v_disc",
    manage_inventory: true,
    allow_backorder: true,
    locations: [{ ...sydneyEmpty, stocked_quantity: 5 }, melbEmpty],
    profile: { is_discontinued: true },
  });
  assert.equal(discontinued.state, "DISCONTINUED");
  assert.equal(discontinued.can_purchase, false);
});

test("TTL reservation partitioning, oversell blocking, bundle expansion, and cart max ETA work cleanly", () => {
  const now = new Date("2026-12-13T10:00:00.000Z").getTime();
  const { active, expired } = partitionExpiredReservations(
    [
      { id: "r1", status: "active", expires_at: "2026-12-13T09:55:00.000Z" },
      { id: "r2", status: "active", expires_at: "2026-12-13T10:15:00.000Z" },
    ],
    now
  );
  assert.equal(expired.length, 1);
  assert.equal(expired[0].id, "r1");
  assert.equal(active.length, 1);
  assert.equal(active[0].id, "r2");

  // Cart A holds last unit (stocked=1) -> Cart B sees 0 available, Cart A sees 1
  const resvRows = [{ cart_id: "cart_A", quantity: 1 }];
  assert.equal(calculateNetAvailableAfterReservations(1, resvRows, "cart_B"), 0);
  assert.equal(calculateNetAvailableAfterReservations(1, resvRows, "cart_A"), 1);

  // Bundle expansion aggregates component demand across bundle_parent SKU and direct lines
  const expanded = expandBundleLineRequests(
    [
      { product_variant_id: "var_bundle_sku", quantity: 2, bundle_id: "bnd_1", is_bundle_parent: true },
      { product_variant_id: "var_cpu", quantity: 1 },
    ],
    {
      bnd_1: [
        { product_variant_id: "var_cpu", qty: 1 },
        { product_variant_id: "var_mobo", qty: 1 },
      ],
    }
  );
  const bndCpu = expanded.find((e) => e.product_variant_id === "var_cpu" && e.bundle_id === "bnd_1");
  const bndMobo = expanded.find((e) => e.product_variant_id === "var_mobo");
  assert.equal(bndCpu?.quantity, 2);
  assert.equal(bndMobo?.quantity, 2);

  // Dispatch ETA takes max over items & marks pickup ineligible if any item is SUPPLIER_CONFIRMED
  const fastItem = resolveVariantAvailability({
    variant_id: "v1",
    manage_inventory: true,
    allow_backorder: false,
    locations: [{ ...sydneyEmpty, stocked_quantity: 5 }, melbEmpty],
    postal_code: "2800", // regional -> 5d carrier transit
  });
  const supItem = resolveVariantAvailability({
    variant_id: "v2",
    manage_inventory: true,
    allow_backorder: false,
    locations: [sydneyEmpty, melbEmpty],
    suppliers: [
      { supplier_id: "sup_1", supplier_availability: "in_stock", supplier_eta_days: 4 },
    ],
    postal_code: "2800",
  });
  const cartEta = computeCartDispatchEta([fastItem, supItem], "2800", "au");
  assert.equal(cartEta.max_dispatch_business_days, 5);
  assert.equal(cartEta.estimated_delivery_business_days, 10); // 1d proc + 4d supplier + 5d regional carrier
  assert.equal(cartEta.pickup_eligible, false);
});

test("condition grading backfill promotion and customer company-role vs staff-role separation", () => {
  const promoted = backfillConditionProfileFromMetadata({
    condition_grade: "open_box_grade_b",
    condition_note: "Minor carton scuff, verified complete",
    warranty_months: 6,
    preorder: false,
  });
  assert.equal(promoted.condition_category, "open_box");
  assert.equal(promoted.open_box_grade, "B");
  assert.equal(promoted.refurb_grade, null);
  assert.equal(promoted.warranty_months, 6);

  // Role-axis separation: customer company roles must never resolve as internal staff roles
  assert.equal(resolveCustomerCompanyRole({ is_admin: true }), "company_admin");
  assert.equal(resolveCustomerCompanyRole({ is_admin: false }), "employee");
  assert.equal(normalizeStaffRole("company_admin"), null);
  assert.equal(normalizeStaffRole("employee"), null);
  assert.ok(!STAFF_ROLES.includes("company_admin" as any));
  assert.ok(!STAFF_ROLES.includes("employee" as any));
});

test("3-component bundle fails atomically when 2 components are stocked and 1 is out of stock (0 partial reservations)", () => {
  const inStockCpu = resolveVariantAvailability({
    variant_id: "var_cpu",
    sku: "CPU-1",
    manage_inventory: true,
    allow_backorder: false,
    locations: [{ ...sydneyEmpty, stocked_quantity: 5 }, melbEmpty],
  });
  const inStockRam = resolveVariantAvailability({
    variant_id: "var_ram",
    sku: "RAM-1",
    manage_inventory: true,
    allow_backorder: false,
    locations: [{ ...sydneyEmpty, stocked_quantity: 4 }, melbEmpty],
  });
  const outOfStockGpu = resolveVariantAvailability({
    variant_id: "var_gpu",
    sku: "GPU-1",
    manage_inventory: true,
    allow_backorder: false,
    locations: [sydneyEmpty, melbEmpty],
  });

  const plan = planAtomicReservations(
    [
      {
        product_variant_id: "var_cpu",
        sku: "CPU-1",
        quantity: 1,
        bundle_id: "bnd_3part",
        manage_inventory: true,
        allow_backorder: false,
        inventory_item_id: "iitem_cpu",
        availability: inStockCpu,
        active_reservations: [],
      },
      {
        product_variant_id: "var_ram",
        sku: "RAM-1",
        quantity: 1,
        bundle_id: "bnd_3part",
        manage_inventory: true,
        allow_backorder: false,
        inventory_item_id: "iitem_ram",
        availability: inStockRam,
        active_reservations: [],
      },
      {
        product_variant_id: "var_gpu",
        sku: "GPU-1",
        quantity: 1,
        bundle_id: "bnd_3part",
        manage_inventory: true,
        allow_backorder: false,
        inventory_item_id: "iitem_gpu",
        availability: outOfStockGpu,
        active_reservations: [],
      },
    ],
    "cart_atomic_test"
  );

  assert.equal(plan.ok, false);
  if (!plan.ok) {
    assert.equal(plan.failed_variant_id, "var_gpu");
    assert.match(plan.message, /Insufficient available stock for GPU-1/);
  }
});
