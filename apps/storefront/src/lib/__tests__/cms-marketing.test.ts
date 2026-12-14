import assert from "node:assert/strict";
import test from "node:test";
import {
  buildContentSeoMeta,
  isContentVisibleToStore,
  resolveEffectiveContentStatus,
  slugifyContentTitle,
} from "../../../../backend/src/utils/cms-logic";
import {
  normalizeSubscriberEmail,
  serializeSubscribersCsv,
  validateCouponEligibility,
} from "../../../../backend/src/utils/marketing-logic";

test("CMS slug generation, draft/scheduled visibility, and SEO fallback meta work cleanly", () => {
  assert.equal(
    slugifyContentTitle("RTX 5080 Thermal Guide: Sydney Summer!"),
    "rtx-5080-thermal-guide-sydney-summer"
  );

  const now = new Date("2026-12-13T12:00:00Z");
  assert.equal(isContentVisibleToStore({ status: "draft", published_at: null }, now), false);
  assert.equal(
    resolveEffectiveContentStatus(
      { status: "scheduled", published_at: "2026-12-20T00:00:00Z" },
      now
    ),
    "scheduled"
  );
  assert.equal(
    isContentVisibleToStore(
      { status: "scheduled", published_at: "2026-12-20T00:00:00Z" },
      now
    ),
    false
  );
  assert.equal(
    isContentVisibleToStore(
      { status: "scheduled", published_at: "2026-12-10T00:00:00Z" },
      now
    ),
    true
  );

  const seo = buildContentSeoMeta({
    title: "AM5 Motherboard VRM Guide",
    excerpt: "Compare B650 and X870 VRM thermals.",
  });
  assert.equal(seo.title, "AM5 Motherboard VRM Guide | CoreWave Commerce Australia");
  assert.equal(seo.description, "Compare B650 and X870 VRM thermals.");
});

test("Coupon validation matrix rejects expired, global over-limit, per-customer cap, wrong-scope, and min-order violations", () => {
  const now = new Date("2026-12-13T12:00:00Z");
  const baseCart = {
    subtotal_aud: 250,
    shipping_aud: 15,
    customer_id: "cus_1",
    customer_email: "buyer@corewave.com.au",
    customer_usage_count: 0,
    items: [
      {
        product_id: "prod_gpu_1",
        collection_id: "pcol_combo",
        brand_handle: "corewave-graphics",
        quantity: 1,
        unit_price: 250,
      },
    ],
    now,
  };

  // Expired
  const expired = validateCouponEligibility(
    {
      code: "OLD10",
      type: "percent",
      value: 10,
      scope: "all",
      status: "active",
      ends_at: "2026-12-01T00:00:00Z",
    },
    baseCart
  );
  assert.equal(expired.valid, false);
  assert.equal(expired.reason, "expired");

  // Global usage limit reached
  const globalCap = validateCouponEligibility(
    {
      code: "FLASH5",
      type: "percent",
      value: 10,
      scope: "all",
      status: "active",
      usage_limit: 5,
      used_count: 5,
    },
    baseCart
  );
  assert.equal(globalCap.valid, false);
  assert.equal(globalCap.reason, "usage_limit_reached");

  // Per-customer usage limit reached
  const perCust = validateCouponEligibility(
    {
      code: "WELCOME10",
      type: "percent",
      value: 10,
      scope: "all",
      status: "active",
      per_customer_limit: 1,
    },
    { ...baseCart, customer_usage_count: 1 }
  );
  assert.equal(perCust.valid, false);
  assert.equal(perCust.reason, "per_customer_limit_reached");

  // Wrong collection scope
  const wrongScope = validateCouponEligibility(
    {
      code: "RAMONLY",
      type: "percent",
      value: 15,
      scope: "collection",
      scope_target_ids: ["pcol_ram"],
      status: "active",
    },
    baseCart
  );
  assert.equal(wrongScope.valid, false);
  assert.equal(wrongScope.reason, "scope_mismatch");

  // Min order threshold
  const minOrder = validateCouponEligibility(
    {
      code: "BIG500",
      type: "fixed",
      value: 50,
      scope: "order_min",
      min_order_aud: 500,
      status: "active",
    },
    baseCart
  );
  assert.equal(minOrder.valid, false);
  assert.equal(minOrder.reason, "min_order_not_met");

  // Valid COMBO coupon on matching collection
  const comboOk = validateCouponEligibility(
    {
      code: "COMBO",
      type: "percent",
      value: 10,
      scope: "collection",
      scope_target_ids: ["pcol_combo"],
      status: "active",
    },
    baseCart
  );
  assert.equal(comboOk.valid, true);
  assert.equal(comboOk.discount_aud, 25);

  // Free shipping coupon
  const shipOk = validateCouponEligibility(
    {
      code: "FREESHIP",
      type: "free_shipping",
      value: 100,
      scope: "all",
      status: "active",
    },
    baseCart
  );
  assert.equal(shipOk.valid, true);
  assert.equal(shipOk.free_shipping, true);
  assert.equal(shipOk.discount_aud, 15);
});

test("Newsletter email normalization and CSV serialization prevent injection", () => {
  assert.equal(
    normalizeSubscriberEmail("  Buyer@CoreWave.COM.AU "),
    "buyer@corewave.com.au"
  );
  const csv = serializeSubscribersCsv([
    {
      id: "sub_1",
      email: "buyer@corewave.com.au",
      status: "subscribed",
      source: "=footer",
      confirmed_at: "2026-12-13T10:00:00Z",
    },
  ]);
  assert.ok(csv.includes("'=footer"));
  assert.ok(csv.includes("buyer@corewave.com.au"));
});
