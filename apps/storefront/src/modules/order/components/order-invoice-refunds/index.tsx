"use client"

import type {
  StoreInvoiceRecord,
  StoreRefundRecord,
} from "@/lib/data/after-sales"
import LocalizedClientLink from "@/modules/common/components/localized-client-link"
import { useState } from "react"

const formatAud = (amt: number | null | undefined) =>
  new Intl.NumberFormat("en-AU", { style: "currency", currency: "AUD" }).format(
    Number(amt || 0)
  )

export default function OrderInvoiceRefunds({
  orderId,
  invoice,
  refunds,
}: {
  orderId: string
  invoice: StoreInvoiceRecord | null
  refunds: StoreRefundRecord[]
}) {
  const [showJson, setShowJson] = useState(false)

  const handleDownloadJson = () => {
    if (!invoice) return
    const payload = JSON.stringify({ invoice, refunds }, null, 2)
    const blob = new Blob([payload], { type: "application/json" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = `${invoice.invoice_number}.json`
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="space-y-4 text-xs" data-testid="order-invoice-refunds">
      <div className="rounded-lg border border-slate-200 p-3 space-y-2">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div>
            <p className="font-semibold text-slate-900">Tax Invoice</p>
            <p
              className="font-mono text-sm font-bold text-slate-900"
              data-testid="order-invoice-number"
            >
              {invoice ? invoice.invoice_number : "Pending Generation"}
            </p>
          </div>
          {invoice && (
            <span className="rounded-full bg-slate-100 px-2.5 py-0.5 font-mono uppercase text-[11px]">
              {invoice.status}
            </span>
          )}
        </div>

        {invoice && (
          <div className="flex items-center gap-2 flex-wrap pt-1">
            <button
              type="button"
              onClick={handleDownloadJson}
              className="rounded-md bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
              data-testid="download-invoice-button"
            >
              Download Invoice
            </button>
            <button
              type="button"
              onClick={() => setShowJson((v) => !v)}
              className="rounded-md border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              {showJson ? "Hide Structured JSON" : "View Invoice JSON"}
            </button>
          </div>
        )}

        {showJson && invoice && (
          <pre
            className="mt-2 max-h-48 overflow-auto rounded bg-slate-950 p-2.5 text-[11px] text-cyan-200 font-mono"
            data-testid="invoice-json-preview"
          >
            {JSON.stringify({ invoice, refunds }, null, 2)}
          </pre>
        )}
      </div>

      {refunds.length > 0 && (
        <div
          className="rounded-lg border border-amber-200 bg-amber-50/70 p-3 space-y-1.5"
          data-testid="order-refund-status-panel"
        >
          <p className="font-semibold text-amber-950">Refund Status</p>
          {refunds.map((rf) => (
            <div
              key={rf.id}
              className="flex items-center justify-between gap-2 text-xs font-mono text-amber-900"
            >
              <span>
                {rf.refund_number} · {rf.reason_label} ({rf.status})
              </span>
              <span className="font-bold">-{formatAud(rf.amount_aud)}</span>
            </div>
          ))}
        </div>
      )}

      <div className="flex items-center gap-3 pt-1">
        <LocalizedClientLink
          href={`/account/rma?order=${orderId}`}
          className="text-cyan-700 hover:underline font-medium"
        >
          Request Return / RMA →
        </LocalizedClientLink>
        <LocalizedClientLink
          href={`/account/support?order=${orderId}`}
          className="text-slate-600 hover:underline font-medium"
        >
          Contact Support →
        </LocalizedClientLink>
      </div>
    </div>
  )
}
