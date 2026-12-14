"use client"

import { createCustomerRma, type StoreRma } from "@/lib/data/after-sales"
import { HttpTypes } from "@medusajs/types"
import { useState } from "react"

export default function RmaPortalClient({
  initialRmas,
  orders,
}: {
  initialRmas: StoreRma[]
  orders: HttpTypes.StoreOrder[]
}) {
  const [rmas, setRmas] = useState<StoreRma[]>(initialRmas)
  const [orderId, setOrderId] = useState(orders[0]?.id ?? "")
  const [type, setType] = useState<"return" | "repair" | "warranty_claim">("return")
  const [reason, setReason] = useState("")
  const [serialNumber, setSerialNumber] = useState("")
  const [description, setDescription] = useState("")
  const [submitting, setSubmitting] = useState(false)
  const [feedback, setFeedback] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!orderId || !reason.trim()) return
    setSubmitting(true)
    setFeedback(null)
    setError(null)

    const selectedOrder = orders.find((o) => o.id === orderId)
    const items = (selectedOrder?.items ?? []).slice(0, 1).map((it: any) => ({
      product_variant_id: it.variant_id || "unknown",
      sku: it.variant_sku || null,
      title: it.title || null,
      quantity: Number(it.quantity ?? 1),
    }))

    const res = await createCustomerRma({
      order_id: orderId,
      type,
      reason: reason.trim(),
      serial_number: serialNumber.trim() || null,
      description: description.trim() || null,
      items,
    })

    setSubmitting(false)
    if (!res.ok || !res.rma) {
      setError(res.error || "Could not submit RMA request.")
      return
    }

    setRmas((prev) => [res.rma!, ...prev])
    setReason("")
    setSerialNumber("")
    setDescription("")
    setFeedback(`Submitted ${res.rma.rma_number} (${res.rma.status}).`)
  }

  return (
    <div className="space-y-8" data-testid="customer-rma-portal">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">
          Returns, Repairs &amp; Warranty (RMA)
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Submit a return authorization or ACL warranty claim for an eligible order and track progress live.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="rounded-xl border border-slate-200 bg-white p-5 space-y-4"
        data-testid="rma-create-form"
      >
        <h2 className="text-base font-semibold text-slate-900">
          New RMA Request
        </h2>

        {feedback && (
          <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-900">
            {feedback}
          </div>
        )}
        {error && (
          <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-900">
            {error}
          </div>
        )}

        {orders.length === 0 ? (
          <p className="text-sm text-slate-500">
            No completed orders found on this account yet.
          </p>
        ) : (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Order
                </label>
                <select
                  aria-label="Order"
                  value={orderId}
                  onChange={(e) => setOrderId(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
                >
                  {orders.map((ord) => (
                    <option key={ord.id} value={ord.id}>
                      Order #{ord.display_id} ({new Intl.NumberFormat("en-AU", { style: "currency", currency: "AUD" }).format(Number(ord.total || 0))})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Request Type
                </label>
                <select
                  aria-label="Request Type"
                  value={type}
                  onChange={(e) => setType(e.target.value as any)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
                >
                  <option value="return">Return</option>
                  <option value="repair">Workshop Repair</option>
                  <option value="warranty_claim">ACL Warranty Claim</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Reason
                </label>
                <input
                  required
                  type="text"
                  placeholder="e.g. No POST / DOA component"
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Component Serial Number (optional)
                </label>
                <input
                  type="text"
                  placeholder="Serial number from hardware or QC"
                  value={serialNumber}
                  onChange={(e) => setSerialNumber(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Fault Description / Details
              </label>
              <textarea
                rows={3}
                placeholder="Describe symptoms, troubleshooting already performed, or return reason..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <button
              type="submit"
              disabled={submitting || !reason.trim()}
              className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
            >
              {submitting ? "Submitting..." : "Submit RMA Request"}
            </button>
          </>
        )}
      </form>

      <div className="space-y-4">
        <h2 className="text-base font-semibold text-slate-900">
          RMA History ({rmas.length})
        </h2>
        {rmas.length === 0 ? (
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-6 text-sm text-slate-500">
            No return or warranty requests recorded yet.
          </div>
        ) : (
          <div className="space-y-3">
            {rmas.map((rma) => (
              <div
                key={rma.id}
                className="rounded-xl border border-slate-200 bg-white p-4 space-y-2"
                data-testid={`rma-card-${rma.rma_number}`}
              >
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-sm font-bold text-slate-900">
                      {rma.rma_number}
                    </span>
                    <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-mono font-semibold text-slate-800">
                      {rma.status}
                    </span>
                    <span className="text-xs text-slate-500 capitalize">
                      {rma.type.replace(/_/g, " ")}
                    </span>
                  </div>
                  <span className="text-xs font-mono text-slate-500">
                    {new Date(rma.created_at).toLocaleDateString("en-AU", {
                      timeZone: "Australia/Sydney",
                    })}
                  </span>
                </div>
                <p className="text-sm font-medium text-slate-800">{rma.reason}</p>
                {rma.description && (
                  <p className="text-xs text-slate-600">{rma.description}</p>
                )}
                {rma.refund_amount !== null && rma.refund_amount !== undefined && (
                  <p className="text-xs font-mono text-emerald-700 font-semibold">
                    Approved / Issued Refund:{" "}
                    {new Intl.NumberFormat("en-AU", {
                      style: "currency",
                      currency: "AUD",
                    }).format(rma.refund_amount)}
                  </p>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
