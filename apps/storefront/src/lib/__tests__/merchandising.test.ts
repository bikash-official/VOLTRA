import assert from "node:assert/strict"
import test from "node:test"
import {
  computeBundlePricing,
  computeCampaignDiscountedAmount,
  computeEffectiveCampaignStatus,
  getActiveAnnouncements,
  getConditionGradeLabel,
  isWithinScheduleWindow,
  orderActiveSections,
  rotateAnnouncementIndex,
} from "../../../../backend/src/utils/merchandising-helpers"

test("computeEffectiveCampaignStatus and isWithinScheduleWindow enforce date bounds", () => {
  const now = new Date("2026-12-13T12:00:00Z")

  assert.equal(
    computeEffectiveCampaignStatus(
      {
        status: "draft",
        starts_at: "2026-12-01T00:00:00Z",
        ends_at: "2026-12-20T00:00:00Z",
      },
      now
    ),
    "draft"
  )

  assert.equal(
    computeEffectiveCampaignStatus(
      {
        status: "active",
        starts_at: "2026-12-14T00:00:00Z",
        ends_at: "2026-12-20T00:00:00Z",
      },
      now
    ),
    "scheduled"
  )

  assert.equal(
    computeEffectiveCampaignStatus(
      {
        status: "active",
        starts_at: "2026-12-01T00:00:00Z",
        ends_at: "2026-12-12T00:00:00Z",
      },
      now
    ),
    "expired"
  )

  assert.equal(
    computeEffectiveCampaignStatus(
      {
        status: "scheduled",
        starts_at: "2026-12-01T00:00:00Z",
        ends_at: "2026-12-20T00:00:00Z",
      },
      now
    ),
    "active"
  )

  assert.equal(
    isWithinScheduleWindow(
      { starts_at: "2026-12-12T00:00:00Z", ends_at: "2026-12-14T00:00:00Z" },
      now
    ),
    true
  )
  assert.equal(
    isWithinScheduleWindow(
      { starts_at: "2026-12-14T00:00:00Z", ends_at: "2026-12-20T00:00:00Z" },
      now
    ),
    false
  )
})

test("computeCampaignDiscountedAmount and computeBundlePricing compute accurate AUD totals", () => {
  assert.equal(
    computeCampaignDiscountedAmount(1000, { type: "percent", value: 15 }),
    850
  )
  assert.equal(
    computeCampaignDiscountedAmount(1000, { type: "fixed", value: 125 }),
    875
  )
  assert.equal(
    computeCampaignDiscountedAmount(50, { type: "fixed", value: 90 }),
    0
  )

  const percentBundle = computeBundlePricing({
    items: [
      { unitPrice: 500, qty: 1 },
      { unitPrice: 250, qty: 2 },
    ],
    mode: "percent_off",
    bundlePrice: 10,
  })
  assert.equal(percentBundle.retailTotal, 1000)
  assert.equal(percentBundle.bundleTotal, 900)
  assert.equal(percentBundle.savingsAmount, 100)
  assert.equal(percentBundle.savingsPercent, 10)

  const fixedBundle = computeBundlePricing({
    items: [
      { unitPrice: 600, qty: 1 },
      { unitPrice: 400, qty: 1 },
    ],
    mode: "fixed",
    bundlePrice: 820,
  })
  assert.equal(fixedBundle.retailTotal, 1000)
  assert.equal(fixedBundle.bundleTotal, 820)
  assert.equal(fixedBundle.savingsAmount, 180)
  assert.equal(fixedBundle.savingsPercent, 18)
})

test("orderActiveSections, announcements filtering, rotation, and condition grade labels", () => {
  const now = new Date("2026-12-13T12:00:00Z")

  const ordered = orderActiveSections(
    [
      { id: "s3", position: 3, enabled: true, starts_at: null, ends_at: null },
      { id: "s_disabled", position: 0, enabled: false, starts_at: null, ends_at: null },
      { id: "s1", position: 1, enabled: true, starts_at: null, ends_at: null },
      { id: "s_expired", position: 2, enabled: true, starts_at: null, ends_at: "2026-12-10T00:00:00Z" },
    ],
    now
  )
  assert.deepEqual(
    ordered.map((s) => s.id),
    ["s1", "s3"]
  )

  const announcements = getActiveAnnouncements(
    [
      { id: "a2", position: 2, enabled: true, starts_at: null, ends_at: null },
      { id: "a_off", position: 0, enabled: false, starts_at: null, ends_at: null },
      { id: "a1", position: 1, enabled: true, starts_at: null, ends_at: null },
    ],
    now
  )
  assert.deepEqual(
    announcements.map((a) => a.id),
    ["a1", "a2"]
  )

  assert.equal(rotateAnnouncementIndex(0, 3), 1)
  assert.equal(rotateAnnouncementIndex(2, 3), 0)
  assert.equal(getConditionGradeLabel("open_box_grade_a"), "Open Box — Grade A")
  assert.equal(getConditionGradeLabel("refurb_grade_b"), "Refurbished — Grade B")
})
