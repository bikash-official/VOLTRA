"use server"

import { sdk } from "@/lib/config"
import { getAuthHeaders } from "@/lib/data/cookies"

export interface StoreRmaItem {
  id: string
  product_variant_id: string
  sku: string | null
  title: string | null
  quantity: number
}

export interface StoreRma {
  id: string
  rma_number: string
  order_id: string
  type: "return" | "repair" | "warranty_claim"
  status: "requested" | "approved" | "in_progress" | "completed" | "rejected"
  reason: string
  description: string | null
  serial_number: string | null
  refund_amount: number | null
  refund_record_id: string | null
  timeline: Array<{
    status: string
    at: string
    actor: string
    note?: string | null
  }> | null
  created_at: string
  items: StoreRmaItem[]
}

export interface StoreSupportMessage {
  id: string
  sender_type: "customer" | "staff"
  sender_id: string
  sender_name: string | null
  body: string
  created_at: string
}

export interface StoreSupportTicket {
  id: string
  ticket_number: string
  order_id: string | null
  subject: string
  description: string
  status: "open" | "in_progress" | "resolved" | "closed"
  priority: "low" | "medium" | "high"
  assigned_to: string | null
  created_at: string
  messages: StoreSupportMessage[]
}

export interface StoreInvoiceRecord {
  id: string
  invoice_number: string
  order_id: string
  status: string
  issued_at: string
  due_at: string | null
  subtotal_aud: number
  tax_total_aud: number
  refunded_total_aud: number
  total_aud: number
  currency_code: string
  line_items: Array<{
    id: string
    title: string
    sku: string | null
    quantity: number
    unit_price_aud: number
    subtotal_aud: number
    tax_total_aud: number
    total_aud: number
  }>
  tax_breakdown: {
    taxable_subtotal_aud: number
    gst_collected_aud: number
    gst_exempt_subtotal_aud: number
    gross_inc_gst_aud: number
  }
}

export interface StoreRefundRecord {
  id: string
  refund_number: string
  amount_aud: number
  reason_code: string
  reason_label: string
  status: string
  captured_at: string | null
  created_at: string
}

export async function listCustomerRmas(): Promise<StoreRma[]> {
  const headers = { ...(await getAuthHeaders()) }
  if (!headers || !("authorization" in headers)) return []

  try {
    const res = await sdk.client.fetch<{ rmas: StoreRma[] }>("/store/rmas", {
      method: "GET",
      headers,
      cache: "no-store",
    })
    return res.rmas ?? []
  } catch {
    return []
  }
}

export async function createCustomerRma(input: {
  order_id: string
  type: "return" | "repair" | "warranty_claim"
  reason: string
  description?: string | null
  serial_number?: string | null
  items?: Array<{
    product_variant_id: string
    sku?: string | null
    title?: string | null
    quantity: number
  }>
}): Promise<{ ok: boolean; rma?: StoreRma; error?: string }> {
  const headers = { ...(await getAuthHeaders()) }
  try {
    const res = await sdk.client.fetch<{ rma: StoreRma }>("/store/rmas", {
      method: "POST",
      headers,
      body: input,
    })
    return { ok: true, rma: res.rma }
  } catch (err: any) {
    return {
      ok: false,
      error: err?.message || "Failed to submit RMA request.",
    }
  }
}

export async function listCustomerTickets(): Promise<StoreSupportTicket[]> {
  const headers = { ...(await getAuthHeaders()) }
  if (!headers || !("authorization" in headers)) return []

  try {
    const res = await sdk.client.fetch<{ tickets: StoreSupportTicket[] }>(
      "/store/support/tickets",
      {
        method: "GET",
        headers,
        cache: "no-store",
      }
    )
    return res.tickets ?? []
  } catch {
    return []
  }
}

export async function createCustomerTicket(input: {
  order_id?: string | null
  subject: string
  description: string
  priority?: "low" | "medium" | "high"
}): Promise<{ ok: boolean; ticket?: StoreSupportTicket; error?: string }> {
  const headers = { ...(await getAuthHeaders()) }
  try {
    const res = await sdk.client.fetch<{ ticket: StoreSupportTicket }>(
      "/store/support/tickets",
      {
        method: "POST",
        headers,
        body: input,
      }
    )
    return { ok: true, ticket: res.ticket }
  } catch (err: any) {
    return {
      ok: false,
      error: err?.message || "Failed to create support ticket.",
    }
  }
}

export async function replyCustomerTicket(
  ticketId: string,
  body: string
): Promise<{ ok: boolean; message?: StoreSupportMessage; error?: string }> {
  const headers = { ...(await getAuthHeaders()) }
  try {
    const res = await sdk.client.fetch<{ message: StoreSupportMessage }>(
      `/store/support/tickets/${ticketId}/messages`,
      {
        method: "POST",
        headers,
        body: { body },
      }
    )
    return { ok: true, message: res.message }
  } catch (err: any) {
    return {
      ok: false,
      error: err?.message || "Failed to send message.",
    }
  }
}

export async function retrieveOrderInvoiceAndRefunds(orderId: string): Promise<{
  invoice: StoreInvoiceRecord | null
  refunds: StoreRefundRecord[]
}> {
  const headers = { ...(await getAuthHeaders()) }
  if (!headers || !("authorization" in headers)) {
    return { invoice: null, refunds: [] }
  }

  try {
    const res = await sdk.client.fetch<{
      invoice: StoreInvoiceRecord | null
      refunds: StoreRefundRecord[]
    }>(`/store/orders/${orderId}/invoice`, {
      method: "GET",
      headers,
      cache: "no-store",
    })
    return {
      invoice: res.invoice ?? null,
      refunds: res.refunds ?? [],
    }
  } catch {
    return { invoice: null, refunds: [] }
  }
}
