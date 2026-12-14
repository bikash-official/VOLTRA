import assert from "node:assert/strict"
import test from "node:test"
import {
  buildApprovedReviewsAggregate,
  isVerifiedPurchaseReview,
  validateReviewPayload,
  type ReviewSummaryRecord,
} from "../../../../backend/src/utils/review-helpers"
import {
  addWishlistProductId,
  mergeWishlistIds as mergeServerWishlistIds,
  removeWishlistProductId,
  sanitizeProductIds,
} from "../../../../backend/src/utils/wishlist-helpers"
import {
  mergeWishlistIds as mergeClientWishlistIds,
  toggleWishlistId,
} from "../util/wishlist-sync"

test("validateReviewPayload enforces 1-5 integer rating, title length, and body length", () => {
  assert.equal(validateReviewPayload({ rating: 0, title: "Good GPU", body: "Runs cool and quiet under load." }).valid, false)
  assert.equal(validateReviewPayload({ rating: 6, title: "Good GPU", body: "Runs cool and quiet under load." }).valid, false)
  assert.equal(validateReviewPayload({ rating: 4.5, title: "Good GPU", body: "Runs cool and quiet under load." }).valid, false)
  assert.equal(validateReviewPayload({ rating: 5, title: "Hi", body: "Runs cool and quiet under load." }).valid, false)
  assert.equal(validateReviewPayload({ rating: 5, title: "Solid GPU", body: "Short" }).valid, false)

  const ok = validateReviewPayload({
    rating: "5",
    title: "  Quiet dual-fan thermals  ",
    body: "  Zero coil whine during 1440p stress benchmarks.  ",
  })
  assert.equal(ok.valid, true)
  assert.equal(ok.rating, 5)
  assert.equal(ok.title, "Quiet dual-fan thermals")
  assert.equal(ok.body, "Zero coil whine during 1440p stress benchmarks.")
})

test("buildApprovedReviewsAggregate excludes pending and rejected reviews and ties verified badge strictly to order_id", () => {
  const rows: ReviewSummaryRecord[] = [
    {
      id: "rev_1",
      product_id: "prod_1",
      customer_id: "cust_1",
      order_id: "ord_123",
      author_name: "Alex Chen",
      rating: 5,
      title: "Verified workstation GPU",
      body: "Delivered fast from Sydney warehouse and passed stress test.",
      status: "approved",
    },
    {
      id: "rev_2",
      product_id: "prod_1",
      customer_id: "cust_2",
      order_id: null,
      author_name: "Jordan Lee",
      rating: 3,
      title: "General impression",
      body: "Clean cooler shroud and clear display port layout.",
      status: "approved",
    },
    {
      id: "rev_3",
      product_id: "prod_1",
      customer_id: "cust_3",
      order_id: "ord_999",
      author_name: "Pending Buyer",
      rating: 1,
      title: "Awaiting moderation",
      body: "Should remain invisible on store route while pending.",
      status: "pending",
    },
    {
      id: "rev_4",
      product_id: "prod_1",
      customer_id: "cust_4",
      order_id: null,
      author_name: "Rejected Spam",
      rating: 1,
      title: "Spam entry",
      body: "Rejected review content should never show on storefront.",
      status: "rejected",
    },
  ]

  const { approved, aggregate } = buildApprovedReviewsAggregate(rows)
  assert.equal(approved.length, 2)
  assert.equal(approved[0].id, "rev_1")
  assert.equal(approved[0].verified_purchase, true)
  assert.equal(approved[1].id, "rev_2")
  assert.equal(approved[1].verified_purchase, false)
  assert.equal(isVerifiedPurchaseReview(rows[0]), true)
  assert.equal(isVerifiedPurchaseReview(rows[1]), false)

  assert.equal(aggregate.count, 2)
  assert.equal(aggregate.average_rating, 4)
  assert.equal(aggregate.rating_breakdown.find((b) => b.stars === 5)?.count, 1)
  assert.equal(aggregate.rating_breakdown.find((b) => b.stars === 3)?.count, 1)

  const emptyAgg = buildApprovedReviewsAggregate([rows[2], rows[3]])
  assert.equal(emptyAgg.approved.length, 0)
  assert.equal(emptyAgg.aggregate.count, 0)
  assert.equal(emptyAgg.aggregate.average_rating, null)
  assert.deepEqual(emptyAgg.aggregate.rating_breakdown, [])
})

test("wishlist helpers sanitize, toggle, and deduplicate during login merge", () => {
  assert.deepEqual(sanitizeProductIds(["prod_a", " ", "prod_a", 123, "prod_b"]), [
    "prod_a",
    "prod_b",
  ])

  const mergedServer = mergeServerWishlistIds(
    ["prod_existing", "prod_shared"],
    ["prod_shared", "prod_guest_only"]
  )
  assert.deepEqual(mergedServer, [
    "prod_existing",
    "prod_shared",
    "prod_guest_only",
  ])

  const added = addWishlistProductId(["prod_a"], "prod_b")
  assert.deepEqual(added, ["prod_a", "prod_b"])

  const removed = removeWishlistProductId(added, "prod_a")
  assert.deepEqual(removed, ["prod_b"])

  const clientMerged = mergeClientWishlistIds(["prod_1"], ["prod_1", "prod_2"])
  assert.deepEqual(clientMerged, ["prod_1", "prod_2"])

  const toggledAdd = toggleWishlistId(["prod_1"], "prod_2")
  assert.equal(toggledAdd.action, "add")
  assert.deepEqual(toggledAdd.nextIds, ["prod_1", "prod_2"])

  const toggledRemove = toggleWishlistId(toggledAdd.nextIds, "prod_1")
  assert.equal(toggledRemove.action, "remove")
  assert.deepEqual(toggledRemove.nextIds, ["prod_2"])
})
