"use client"

import LocalizedClientLink from "@/modules/common/components/localized-client-link"
import { ChatBubbleLeftRight, XMark } from "@medusajs/icons"
import { useState } from "react"

/**
 * Tawk.to Live Chat Widget Stub (Dev / Staging Placeholder).
 *
 * Renders with fixed positioning (`z-40`) so it causes 0 CLS and loads lazily
 * via dynamic import (`ssr: false`). Clearly labelled as a dev placeholder
 * until `NEXT_PUBLIC_TAWK_PROPERTY_ID` is provisioned for production.
 */
export default function LiveChatWidget() {
  const [open, setOpen] = useState(false)
  const tawkPropertyId = process.env.NEXT_PUBLIC_TAWK_PROPERTY_ID

  return (
    <div
      className="fixed bottom-5 right-5 z-40 flex flex-col items-end gap-2"
      data-testid="live-chat-widget"
    >
      {open && (
        <div
          role="dialog"
          aria-label="CoreWave Live Chat (Tawk.to Dev Placeholder)"
          className="w-80 max-w-[calc(100vw-2.5rem)] rounded-card border border-border-subtle bg-surface-page shadow-2xl overflow-hidden"
        >
          <div className="bg-corewave-navy text-white px-4 py-3 flex items-center justify-between gap-2 border-b border-corewave-cyan/30">
            <div>
              <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-corewave-cyan">
                Tawk.to · Dev Placeholder
              </p>
              <p className="text-sm font-bold leading-snug">
                CoreWave Sydney Hardware Chat
              </p>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close live chat panel"
              className="rounded-full p-1 text-slate-300 hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-corewave-cyan"
            >
              <XMark className="w-4 h-4" />
            </button>
          </div>

          <div className="p-4 flex flex-col gap-3 text-xs text-text-secondary">
            <div className="rounded-control border border-amber-500/40 bg-status-supplier-bg px-3 py-2 text-[11px] text-corewave-graphite">
              <strong className="font-mono text-status-supplier">
                DEV STUB:
              </strong>{" "}
              {tawkPropertyId
                ? `Configured for Tawk.to property ${tawkPropertyId}.`
                : "No live Tawk.to agents connected in sandbox mode. Set NEXT_PUBLIC_TAWK_PROPERTY_ID before production cutover."}
            </div>

            <p className="leading-relaxed">
              Need immediate assistance with an order, custom PC build check, or
              RMA claim? Use our live self-service portals:
            </p>

            <div className="flex flex-col gap-1.5">
              <LocalizedClientLink
                href="/account/support"
                onClick={() => setOpen(false)}
                className="rounded-control border border-border-subtle bg-surface-subtle px-3 py-2 font-semibold text-corewave-graphite hover:border-corewave-blue hover:text-corewave-blue transition-colors"
              >
                Lodge Support Ticket →
              </LocalizedClientLink>
              <LocalizedClientLink
                href="/account/rma"
                onClick={() => setOpen(false)}
                className="rounded-control border border-border-subtle bg-surface-subtle px-3 py-2 font-semibold text-corewave-graphite hover:border-corewave-blue hover:text-corewave-blue transition-colors"
              >
                Warranty &amp; RMA Portal →
              </LocalizedClientLink>
              <LocalizedClientLink
                href="/faq"
                onClick={() => setOpen(false)}
                className="rounded-control border border-border-subtle bg-surface-subtle px-3 py-2 font-semibold text-corewave-graphite hover:border-corewave-blue hover:text-corewave-blue transition-colors"
              >
                Browse FAQ &amp; Help Centre →
              </LocalizedClientLink>
            </div>
          </div>
        </div>
      )}

      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-label="Open CoreWave live chat (Tawk.to dev placeholder)"
        data-testid="live-chat-trigger"
        className="inline-flex h-11 items-center gap-2 rounded-full border border-corewave-cyan/40 bg-corewave-navy px-4 text-xs font-semibold text-white shadow-lg hover:bg-corewave-graphite transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-corewave-cyan"
      >
        <ChatBubbleLeftRight className="w-4 h-4 text-corewave-cyan shrink-0" />
        <span>Live Chat</span>
        <span className="rounded-full bg-corewave-cyan/20 px-1.5 py-0.5 font-mono text-[9px] uppercase tracking-wider text-corewave-cyan">
          Dev
        </span>
      </button>
    </div>
  )
}
