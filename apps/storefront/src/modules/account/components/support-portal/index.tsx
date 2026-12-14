"use client"

import {
  createCustomerTicket,
  replyCustomerTicket,
  type StoreSupportTicket,
} from "@/lib/data/after-sales"
import { HttpTypes } from "@medusajs/types"
import { useState } from "react"

export default function SupportPortalClient({
  initialTickets,
  orders,
}: {
  initialTickets: StoreSupportTicket[]
  orders: HttpTypes.StoreOrder[]
}) {
  const [tickets, setTickets] = useState<StoreSupportTicket[]>(initialTickets)
  const [selectedId, setSelectedId] = useState<string>(
    initialTickets[0]?.id ?? ""
  )
  const [orderId, setOrderId] = useState("")
  const [priority, setPriority] = useState<"low" | "medium" | "high">("medium")
  const [subject, setSubject] = useState("")
  const [description, setDescription] = useState("")
  const [replyBody, setReplyBody] = useState("")
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const activeTicket =
    tickets.find((t) => t.id === selectedId) ?? tickets[0] ?? null

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!subject.trim() || !description.trim()) return
    setSubmitting(true)
    setError(null)

    const res = await createCustomerTicket({
      order_id: orderId || null,
      priority,
      subject: subject.trim(),
      description: description.trim(),
    })

    setSubmitting(false)
    if (!res.ok || !res.ticket) {
      setError(res.error || "Could not submit support ticket.")
      return
    }

    setTickets((prev) => [res.ticket!, ...prev])
    setSelectedId(res.ticket!.id)
    setSubject("")
    setDescription("")
  }

  const handleReply = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!activeTicket || !replyBody.trim()) return
    setSubmitting(true)
    setError(null)

    const res = await replyCustomerTicket(activeTicket.id, replyBody.trim())
    setSubmitting(false)
    if (!res.ok || !res.message) {
      setError(res.error || "Could not post reply.")
      return
    }

    setTickets((prev) =>
      prev.map((t) =>
        t.id === activeTicket.id
          ? { ...t, messages: [...(t.messages ?? []), res.message!] }
          : t
      )
    )
    setReplyBody("")
  }

  return (
    <div className="space-y-8" data-testid="customer-support-portal">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Support Tickets</h1>
        <p className="text-sm text-slate-600 mt-1">
          Contact CoreWave Australia support for technical assistance, order enquiries, or B2B procurement help.
        </p>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-900">
          {error}
        </div>
      )}

      <form
        onSubmit={handleCreate}
        className="rounded-xl border border-slate-200 bg-white p-5 space-y-4"
        data-testid="support-ticket-form"
      >
        <h2 className="text-base font-semibold text-slate-900">
          Open a New Support Ticket
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Related Order (optional)
            </label>
            <select
              aria-label="Related order"
              value={orderId}
              onChange={(e) => setOrderId(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
            >
              <option value="">General enquiry</option>
              {orders.map((ord) => (
                <option key={ord.id} value={ord.id}>
                  Order #{ord.display_id}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Priority
            </label>
            <select
              aria-label="Priority"
              value={priority}
              onChange={(e) => setPriority(e.target.value as any)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
            >
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
            </select>
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">
            Subject
          </label>
          <input
            required
            type="text"
            placeholder="e.g. Custom PC BIOS update question"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">
            Message
          </label>
          <textarea
            required
            rows={3}
            placeholder="Share details so our Sydney team can help quickly..."
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
        </div>

        <button
          type="submit"
          disabled={submitting || !subject.trim() || !description.trim()}
          className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
        >
          {submitting ? "Sending..." : "Submit Support Ticket"}
        </button>
      </form>

      <div className="space-y-4">
        <h2 className="text-base font-semibold text-slate-900">
          Your Ticket History ({tickets.length})
        </h2>
        {tickets.length === 0 ? (
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-6 text-sm text-slate-500">
            No support tickets opened yet.
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <div className="lg:col-span-5 space-y-2">
              {tickets.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setSelectedId(t.id)}
                  className={`w-full text-left rounded-xl border p-3.5 transition-colors ${
                    activeTicket?.id === t.id
                      ? "border-cyan-500 bg-cyan-50/40"
                      : "border-slate-200 bg-white hover:border-slate-300"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-bold text-slate-900">
                      {t.ticket_number}
                    </span>
                    <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-mono">
                      {t.status}
                    </span>
                  </div>
                  <p className="text-sm font-medium text-slate-800 mt-1 truncate">
                    {t.subject}
                  </p>
                </button>
              ))}
            </div>

            {activeTicket && (
              <div className="lg:col-span-7 rounded-xl border border-slate-200 bg-white p-4 space-y-4">
                <div className="border-b border-slate-100 pb-3">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-semibold text-slate-900">
                      {activeTicket.ticket_number} — {activeTicket.subject}
                    </h3>
                    <span className="font-mono text-xs rounded-full bg-slate-100 px-2.5 py-0.5">
                      {activeTicket.status}
                    </span>
                  </div>
                </div>

                <div className="space-y-2.5 max-h-72 overflow-y-auto">
                  {(activeTicket.messages ?? []).map((msg) => (
                    <div
                      key={msg.id}
                      className={`rounded-lg p-3 text-xs border ${
                        msg.sender_type === "staff"
                          ? "border-cyan-200 bg-cyan-50/60"
                          : "border-slate-200 bg-slate-50"
                      }`}
                    >
                      <div className="flex items-center justify-between font-mono text-[11px] text-slate-500 mb-1">
                        <span>
                          {msg.sender_type === "staff"
                            ? "CoreWave Support"
                            : msg.sender_name || "You"}
                        </span>
                        <span>
                          {new Date(msg.created_at).toLocaleString("en-AU", {
                            timeZone: "Australia/Sydney",
                          })}
                        </span>
                      </div>
                      <p className="text-slate-800 whitespace-pre-wrap">
                        {msg.body}
                      </p>
                    </div>
                  ))}
                </div>

                <form onSubmit={handleReply} className="space-y-2 pt-2 border-t border-slate-100">
                  <textarea
                    rows={2}
                    placeholder="Add a follow-up message..."
                    value={replyBody}
                    onChange={(e) => setReplyBody(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                  />
                  <button
                    type="submit"
                    disabled={submitting || !replyBody.trim()}
                    className="rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
                  >
                    Send Reply
                  </button>
                </form>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
