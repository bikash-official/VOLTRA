import assert from "node:assert/strict"
import test from "node:test"
import {
  canAssignSupportTicket,
  canTransitionRmaStatus,
  canTransitionTicketStatus,
  DEFAULT_REFUND_REASONS,
  formatSequentialInvoiceNumber,
  validatePartialRefundAmount,
} from "../../../../backend/src/utils/after-sales-logic"
import {
  computeGstTaxReport,
  serializeGstTaxReportCsv,
} from "../../../../backend/src/utils/gst-tax-report"

test("RMA status state machine enforces valid workflow transitions", () => {
  assert.equal(canTransitionRmaStatus("requested", "approved"), true)
  assert.equal(canTransitionRmaStatus("requested", "rejected"), true)
  assert.equal(canTransitionRmaStatus("requested", "completed"), false)
  assert.equal(canTransitionRmaStatus("approved", "in_progress"), true)
  assert.equal(canTransitionRmaStatus("approved", "completed"), true)
  assert.equal(canTransitionRmaStatus("in_progress", "completed"), true)
  assert.equal(canTransitionRmaStatus("completed", "rejected"), false)
  assert.equal(canTransitionRmaStatus("rejected", "approved"), false)
})

test("Support ticket status transitions and staff assignment permissions enforce governance", () => {
  assert.equal(canTransitionTicketStatus("open", "in_progress"), true)
  assert.equal(canTransitionTicketStatus("open", "resolved"), true)
  assert.equal(canTransitionTicketStatus("resolved", "closed"), true)
  assert.equal(canTransitionTicketStatus("closed", "open"), true)

  assert.equal(canAssignSupportTicket("support_agent", "user_sup_1"), true)
  assert.equal(canAssignSupportTicket("super_admin", null), true)
  assert.equal(canAssignSupportTicket("merchandiser", "user_sup_1"), false)
  assert.equal(canAssignSupportTicket("finance_manager", "user_sup_1"), false)
})

test("Partial refund validation enforces captured AUD balance and seeded standard reasons exist", () => {
  assert.ok(DEFAULT_REFUND_REASONS.some((r) => r.code === "defective"))
  assert.ok(DEFAULT_REFUND_REASONS.some((r) => r.code === "warranty_claim"))

  const firstPartial = validatePartialRefundAmount(
    { capturedPaymentAmountAud: 250, existingRefundsAud: [] },
    100
  )
  assert.equal(firstPartial.ok, true)
  assert.equal(firstPartial.remaining_refundable_aud, 150)

  const secondPartial = validatePartialRefundAmount(
    { capturedPaymentAmountAud: 250, existingRefundsAud: [100] },
    150
  )
  assert.equal(secondPartial.ok, true)
  assert.equal(secondPartial.remaining_refundable_aud, 0)

  const overRefund = validatePartialRefundAmount(
    { capturedPaymentAmountAud: 250, existingRefundsAud: [100, 100] },
    60
  )
  assert.equal(overRefund.ok, false)
  assert.match(overRefund.error || "", /exceeds remaining refundable balance/)

  const uncaptured = validatePartialRefundAmount(
    { capturedPaymentAmountAud: 0, existingRefundsAud: [] },
    25
  )
  assert.equal(uncaptured.ok, false)
})

test("GST tax report computes 10% GST vs GST-Exempt breakdown across periods with refund offsets and safe CSV", () => {
  const report = computeGstTaxReport({
    period: "monthly",
    from: "2026-12-01",
    to: "2026-12-31",
    orders: [
      {
        id: "ord_1",
        created_at: "2026-12-10T04:00:00Z",
        currency_code: "aud",
        status: "pending",
        items: [
          {
            subtotal: 1000,
            tax_total: 100,
            total: 1100,
            tax_lines: [{ rate: 10, total: 100 }],
          },
          {
            subtotal: 150,
            tax_total: 0,
            total: 150,
            tax_lines: [{ rate: 0, total: 0 }],
          },
        ],
        shipping_methods: [
          {
            subtotal: 20,
            tax_total: 2,
            total: 22,
            tax_lines: [{ rate: 10, total: 2 }],
          },
        ],
      },
      {
        id: "ord_outside",
        created_at: "2026-11-15T04:00:00Z",
        currency_code: "aud",
        status: "pending",
        items: [{ subtotal: 500, tax_total: 50, total: 550, tax_lines: [{ rate: 10, total: 50 }] }],
      },
    ],
    refunds: [
      {
        order_id: "ord_1",
        amount_aud: 127.2,
        status: "captured",
        captured_at: "2026-12-12T04:00:00Z",
      },
    ],
  })

  assert.equal(report.rows.length, 1)
  assert.equal(report.totals.order_count, 1)
  assert.equal(report.totals.taxable_subtotal_aud, 1020)
  assert.equal(report.totals.gst_collected_aud, 102)
  assert.equal(report.totals.gst_exempt_subtotal_aud, 150)
  assert.equal(report.totals.refunded_aud, 127.2)
  assert.ok(report.totals.net_gst_payable_aud < report.totals.gst_collected_aud)

  const csv = serializeGstTaxReportCsv(report)
  assert.match(csv, /^period_key,period_label,order_count/)
  assert.match(csv, /"2026-12"/)
})

test("Sequential invoice number formatting produces unique padded numbers", () => {
  const nums = [1, 2, 12, 1000].map((seq) =>
    formatSequentialInvoiceNumber(2026, seq)
  )
  assert.deepEqual(nums, [
    "INV-2026-0001",
    "INV-2026-0002",
    "INV-2026-0012",
    "INV-2026-1000",
  ])
  assert.equal(new Set(nums).size, 4)
})
