import assert from "node:assert/strict";
import test from "node:test";
import {
  buildBiReport,
  serializeBiReportCsv,
  toBiPeriodKey,
} from "../../../../backend/src/utils/bi-reports";
import {
  buildBackfillBrandsFromProducts,
  sortBrandsForStore,
} from "../../../../backend/src/utils/brand-logic";
import {
  buildComparisonMatrixRows,
  selectComparableAttributesForProducts,
} from "../../../../backend/src/utils/comparison-logic";
import {
  expandPrebuiltItemsToDemand,
} from "../../../../backend/src/utils/prebuilt-logic";
import {
  expandBundleLineRequests,
  planAtomicReservations,
  resolveVariantAvailability,
} from "../../../../backend/src/utils/availability-engine";

test("Brand backfill aggregates metadata.brand deterministically and sorts featured strip", () => {
  const rows = buildBackfillBrandsFromProducts([
    { id: "prod_1", metadata: { brand: "CoreWave Graphics" } },
    { id: "prod_2", metadata: { brand: "CoreWave Graphics" } },
    { id: "prod_3", metadata: { brand: "CoreWave Memory" } },
  ]);
  assert.equal(rows.length, 2);
  assert.deepEqual(rows[0].product_ids, ["prod_1", "prod_2"]);

  const featured = sortBrandsForStore(
    [
      { name: "Beta", featured: true, sort_order: 20 },
      { name: "Alpha", featured: true, sort_order: 10 },
      { name: "Hidden", featured: false, sort_order: 5 },
    ],
    { featuredOnly: true }
  );
  assert.deepEqual(
    featured.map((b) => b.name),
    ["Alpha", "Beta"]
  );
});

test("Prebuilt recipe expands BOM components and fails atomically when one component lacks stock", () => {
  const expandedDemand = expandPrebuiltItemsToDemand([
    { product_variant_id: "var_cpu", slot: "cpu", qty: 1 },
    { product_variant_id: "var_ram", slot: "ram", qty: 2 },
    { product_variant_id: "var_gpu", slot: "gpu", qty: 1 },
  ]);
  assert.equal(expandedDemand.length, 3);
  assert.equal(expandedDemand[1].qty, 2);

  const bundleExpanded = expandBundleLineRequests(
    [
      {
        product_variant_id: "var_prebuilt_virtual",
        quantity: 1,
        bundle_id: "prebuilt:pbr_1",
        is_bundle_parent: true,
        prebuilt_recipe_id: "pbr_1",
      },
    ],
    {
      "prebuilt:pbr_1": [
        { product_variant_id: "var_cpu", qty: 1 },
        { product_variant_id: "var_ram", qty: 2 },
        { product_variant_id: "var_gpu", qty: 1 },
      ],
    }
  );

  const mkAvail = (variantId: string, qty: number) =>
    resolveVariantAvailability({
      variant_id: variantId,
      manage_inventory: true,
      allow_backorder: false,
      locations: [
        {
          stock_location_id: "sloc_syd",
          location_name: "CoreWave Sydney Hub",
          location_kind: "corewave_hub",
          stocked_quantity: qty,
          reserved_quantity: 0,
          processing_days: 1,
          low_stock_threshold: 5,
          pickup_enabled: true,
        },
      ],
      suppliers: [],
    });

  const failedPlan = planAtomicReservations(
    [
      {
        product_variant_id: "var_cpu",
        quantity: bundleExpanded[0].quantity,
        bundle_id: "prebuilt:pbr_1",
        manage_inventory: true,
        allow_backorder: false,
        inventory_item_id: "iitem_cpu",
        availability: mkAvail("var_cpu", 5),
        active_reservations: [],
      },
      {
        product_variant_id: "var_ram",
        quantity: bundleExpanded[1].quantity,
        bundle_id: "prebuilt:pbr_1",
        manage_inventory: true,
        allow_backorder: false,
        inventory_item_id: "iitem_ram",
        availability: mkAvail("var_ram", 5),
        active_reservations: [],
      },
      {
        product_variant_id: "var_gpu",
        quantity: bundleExpanded[2].quantity,
        bundle_id: "prebuilt:pbr_1",
        manage_inventory: true,
        allow_backorder: false,
        inventory_item_id: "iitem_gpu",
        availability: mkAvail("var_gpu", 0),
        active_reservations: [],
      },
    ],
    "cart_pbr_1"
  );

  assert.equal(failedPlan.ok, false);
  if (!failedPlan.ok) {
    assert.equal(failedPlan.failed_variant_id, "var_gpu");
  }
});

test("Comparison attribute manager scopes by category, respects sort order, and formats units", () => {
  const attrs = [
    { id: "1", category_handle: null, label: "Brand", source_field: "metadata.brand", unit: null, sort_order: 1, enabled: true },
    { id: "2", category_handle: "cpus", label: "CPU Socket", source_field: "metadata.socket", unit: null, sort_order: 10, enabled: true },
    { id: "3", category_handle: "cpus", label: "TDP", source_field: "metadata.tdp_watts", unit: "W", sort_order: 20, enabled: true },
    { id: "4", category_handle: "gpus", label: "VRAM", source_field: "metadata.vram_gb", unit: "GB", sort_order: 10, enabled: true },
    { id: "5", category_handle: null, label: "Hidden", source_field: "metadata.secret", unit: null, sort_order: 99, enabled: false },
  ];
  const cpus = [
    {
      id: "p1",
      categories: [{ handle: "cpus" }],
      metadata: { brand: "CoreWave Processors", socket: "AM5", tdp_watts: 120 },
    },
    {
      id: "p2",
      categories: [{ handle: "cpus" }],
      metadata: { brand: "CoreWave Processors", socket: "AM5", tdp_watts: 65 },
    },
  ];

  const selected = selectComparableAttributesForProducts(attrs, cpus);
  assert.deepEqual(
    selected.map((s) => s.label),
    ["Brand", "CPU Socket", "TDP"]
  );

  const matrix = buildComparisonMatrixRows(attrs, cpus);
  assert.deepEqual(matrix[2].values, ["120 W", "65 W"]);
});

test("BI Report computes period buckets, GST-exempt margin math, and strictly restricts cost/margin to super_admin only", () => {
  assert.equal(toBiPeriodKey("2026-12-13T10:00:00Z", "monthly"), "2026-12");
  assert.equal(toBiPeriodKey("2026-12-13T10:00:00Z", "quarterly"), "2026-Q4");

  const sampleInput = {
    lines: [
      {
        order_id: "ord_1",
        created_at: "2026-12-10T10:00:00Z",
        category_handle: "gpus",
        category_name: "Graphics Cards",
        brand_name: "CoreWave Graphics",
        quantity: 1,
        line_total_aud: 1100,
        line_tax_aud: 100,
        is_gst_exempt: false,
        unit_supplier_cost_aud: 750,
      },
      {
        order_id: "ord_2",
        created_at: "2026-12-11T10:00:00Z",
        category_handle: "software",
        category_name: "GST-Exempt",
        brand_name: "CoreWave Direct",
        quantity: 1,
        line_total_aud: 500,
        line_tax_aud: 0,
        is_gst_exempt: true,
        unit_supplier_cost_aud: 400,
      },
    ],
    lowStock: [
      {
        variant_id: "var_1",
        sku: "CW-LOW-1",
        product_title: "Test GPU",
        location_name: "Sydney Hub",
        stocked_quantity: 2,
        low_stock_threshold: 5,
      },
    ],
    suppliers: [],
    rmaRefund: {
      total_orders: 2,
      total_revenue_aud: 1600,
      total_rmas: 1,
      completed_rmas: 1,
      total_refunds: 1,
      refunded_amount_aud: 100,
    },
    period: "monthly" as const,
  };

  // Super admin unlocks cost & margin: ex-GST = 1000 + 500 = 1500, cost = 750 + 400 = 1150 -> profit = 350 (23.3%)
  const adminReport = buildBiReport({ ...sampleInput, role: "super_admin" });
  assert.equal(adminReport.margin_visible, true);
  assert.equal(adminReport.summary.revenue_ex_gst_aud, 1500);
  assert.equal(adminReport.summary.gst_collected_aud, 100);
  assert.equal(adminReport.summary.gst_exempt_revenue_aud, 500);
  assert.equal(adminReport.summary.supplier_cost_aud, 1150);
  assert.equal(adminReport.summary.gross_profit_aud, 350);
  assert.equal(adminReport.summary.gross_margin_pct, 23.3);
  assert.equal(adminReport.low_stock[0].deficit, 3);

  // Finance manager and sales manager receive revenue report WITHOUT cost/margin columns
  const financeReport = buildBiReport({ ...sampleInput, role: "finance_manager" });
  assert.equal(financeReport.margin_visible, false);
  assert.equal(financeReport.summary.gross_revenue_inc_gst_aud, 1600);
  assert.equal(financeReport.summary.supplier_cost_aud, null);
  assert.equal(financeReport.summary.gross_profit_aud, null);
  assert.equal(financeReport.summary.gross_margin_pct, null);
  assert.equal(financeReport.sales_by_brand[0].gross_margin_pct, null);

  const salesReport = buildBiReport({ ...sampleInput, role: "sales_manager" });
  assert.equal(salesReport.margin_visible, false);
  assert.equal(salesReport.summary.gross_revenue_inc_gst_aud, 1600);
  assert.equal(salesReport.summary.supplier_cost_aud, null);
  assert.equal(salesReport.summary.gross_profit_aud, null);
  assert.equal(salesReport.sales_by_brand[0].gross_margin_pct, null);

  const adminCsv = serializeBiReportCsv(adminReport, "sales_by_category");
  assert.ok(adminCsv.includes("gross_margin_pct"));
  const financeCsv = serializeBiReportCsv(financeReport, "sales_by_category");
  assert.equal(financeCsv.includes("gross_margin_pct"), false);
  const salesCsv = serializeBiReportCsv(salesReport, "sales_by_category");
  assert.equal(salesCsv.includes("gross_margin_pct"), false);
});
