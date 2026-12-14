import assert from "node:assert/strict";
import test from "node:test";
import {
  validatePartialRefundAmount,
} from "../../../../backend/src/utils/after-sales-logic";
import {
  partitionExpiredReservations,
  planAtomicReservations,
  resolveVariantAvailability,
} from "../../../../backend/src/utils/availability-engine";
import {
  isValidEmailAddress,
  normalizeCouponCode,
  validatePromotionStackingCompatibility,
} from "../../../../backend/src/utils/marketing-logic";
import {
  validateReviewPayload,
} from "../../../../backend/src/utils/review-helpers";

test("B1: Promotion stacking rejects duplicate manual coupons and campaign+coupon double-discounts, and blocks over-refund", () => {
  const manualStack = validatePromotionStackingCompatibility({
    incomingCode: "SAVE10",
    incomingType: "percent",
    existingPromotions: [{ code: "WELCOME10", is_automatic: false }],
  });
  assert.equal(manualStack.ok, false);

  const autoStack = validatePromotionStackingCompatibility({
    incomingCode: "WELCOME10",
    incomingType: "percent",
    existingPromotions: [
      {
        code: "CW_FLASH15",
        is_automatic: true,
        application_method: { target_type: "items" },
      },
    ],
  });
  assert.equal(autoStack.ok, false);

  // Free shipping voucher can pair with an item campaign without double-discounting items
  const shipWithAuto = validatePromotionStackingCompatibility({
    incomingCode: "FREESHIP",
    incomingType: "free_shipping",
    existingPromotions: [
      {
        code: "CW_FLASH15",
        is_automatic: true,
        application_method: { target_type: "items" },
      },
    ],
  });
  assert.equal(shipWithAuto.ok, true);

  // Over-refund must be blocked against actually captured discounted amount
  const overRefund = validatePartialRefundAmount(
    { capturedPaymentAmountAud: 249.5, existingRefundsAud: [100] },
    150
  );
  assert.equal(overRefund.ok, false);
});

test("B3: Atomic reservation prevents competing cart from claiming last unit and TTL expiration restores stock", () => {
  const avail = resolveVariantAvailability({
    variant_id: "var_last_unit",
    manage_inventory: true,
    allow_backorder: false,
    locations: [
      {
        stock_location_id: "sloc_syd",
        location_name: "CoreWave Sydney Hub",
        location_kind: "corewave_hub",
        stocked_quantity: 1,
        reserved_quantity: 0,
        processing_days: 1,
        low_stock_threshold: 5,
        pickup_enabled: true,
      },
    ],
    suppliers: [],
  });

  // Cart 1 holds the 1 active reservation
  const cart2Plan = planAtomicReservations(
    [
      {
        product_variant_id: "var_last_unit",
        quantity: 1,
        bundle_id: null,
        manage_inventory: true,
        allow_backorder: false,
        inventory_item_id: "iitem_1",
        availability: avail,
        active_reservations: [
          {
            cart_id: "cart_winner",
            stock_location_id: "sloc_syd",
            quantity: 1,
          },
        ],
      },
    ],
    "cart_loser"
  );
  assert.equal(cart2Plan.ok, false);

  // TTL expiry moves expired reservation out of active pool
  const { active, expired } = partitionExpiredReservations(
    [
      {
        id: "sres_1",
        cart_id: "cart_winner",
        product_variant_id: "var_last_unit",
        stock_location_id: "sloc_syd",
        quantity: 1,
        status: "active",
        expires_at: new Date(Date.now() - 1_000),
      },
    ],
    Date.now()
  );
  assert.equal(expired.length, 1);
  assert.equal(active.length, 0);
});

test("B5: Input fuzzing rejects XSS newsletter emails, HTML/script review payloads, and normalizes SQLi coupons", () => {
  assert.equal(isValidEmailAddress("<script>alert(1)</script>@evil.com"), false);
  assert.equal(isValidEmailAddress("\"quoted\"@evil.com"), false);
  assert.equal(isValidEmailAddress("valid.buyer+au@corewave.com.au"), true);

  const xssReview = validateReviewPayload({
    rating: 5,
    title: "<img src=x onerror=alert(1)>",
    body: "<script>alert('xss')</script> great gpu review",
  });
  assert.equal(xssReview.valid, false);

  const normalizedSql = normalizeCouponCode("'; DROP TABLE coupon_rule;--");
  assert.equal(/^[A-Z0-9_-]+$/.test(normalizedSql), false);
});
