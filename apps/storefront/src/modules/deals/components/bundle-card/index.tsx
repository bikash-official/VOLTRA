"use client"

import { addToCartEventBus } from "@/lib/data/cart-event-bus"
import type { StoreBundle } from "@/lib/data/merchandising"
import { convertToLocale } from "@/lib/util/money"
import { CheckMini, ShoppingBag } from "@medusajs/icons"
import { useState } from "react"

export default function BundleCard({
  bundle,
  regionId,
}: {
  bundle: StoreBundle
  regionId?: string
}) {
  const [added, setAdded] = useState(false)

  const handleAddBundle = () => {
    if (!regionId || !bundle.items.length) return
    const validItems = bundle.items.filter(
      (it) => Boolean(it.variant?.id)
    )
    if (!validItems.length) return

    addToCartEventBus.emitCartAdd({
      lineItems: validItems.map((it) => ({
        productVariant: {
          id: it.variant!.id,
          title: it.variant!.title,
          product: {
            id: it.variant!.product_id || "",
            title: it.variant!.product_title,
            handle: it.variant!.product_handle || "",
            thumbnail: it.variant!.thumbnail || undefined,
          },
        } as any,
        quantity: it.qty,
      })),
      regionId,
    })

    setAdded(true)
    setTimeout(() => setAdded(false), 1800)
  }

  return (
    <article
      className="flex flex-col justify-between rounded-card border border-border-subtle bg-surface-page p-5 shadow-card-rest hover:border-corewave-cyan/60 hover:shadow-card-hover transition-all"
      data-testid={`bundle-card-${bundle.id}`}
    >
      <div className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-2">
          <span className="rounded-full bg-corewave-cyan/15 px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-corewave-cyan-hover">
            HARDWARE BUNDLE
          </span>
          {bundle.pricing.savingsPercent > 0 && (
            <span className="rounded-full bg-status-stock-bg px-2.5 py-0.5 font-mono text-[10px] font-bold text-status-stock tabular-nums">
              Save {bundle.pricing.savingsPercent}%
            </span>
          )}
        </div>

        <h3 className="text-base font-bold text-corewave-graphite">
          {bundle.name}
        </h3>
        {bundle.description && (
          <p className="text-xs text-text-secondary leading-relaxed">
            {bundle.description}
          </p>
        )}

        <ul className="flex flex-col gap-1.5 rounded-control border border-border-subtle bg-surface-subtle p-3 text-xs">
          {bundle.items.map((item) => (
            <li
              key={item.id}
              className="flex items-center justify-between gap-2 text-corewave-graphite"
            >
              <span className="truncate">
                <span className="font-mono font-semibold text-corewave-blue mr-1">
                  {item.qty}×
                </span>
                {item.variant?.product_title || item.product_variant_id}
              </span>
              {item.variant && (
                <span className="font-mono text-[11px] text-text-muted tabular-nums shrink-0">
                  {convertToLocale({
                    amount: item.variant.unit_price * item.qty,
                    currency_code: bundle.currency_code || "AUD",
                  })}
                </span>
              )}
            </li>
          ))}
        </ul>
      </div>

      <div className="mt-4 pt-4 border-t border-border-subtle flex items-center justify-between gap-3">
        <div>
          <div className="flex items-baseline gap-2">
            <span
              className="font-mono text-lg font-bold text-corewave-graphite tabular-nums"
              data-testid={`bundle-price-${bundle.id}`}
            >
              {convertToLocale({
                amount: bundle.pricing.bundleTotal,
                currency_code: bundle.currency_code || "AUD",
              })}
            </span>
            {bundle.pricing.retailTotal > bundle.pricing.bundleTotal && (
              <span className="font-mono text-xs line-through text-text-muted tabular-nums">
                {convertToLocale({
                  amount: bundle.pricing.retailTotal,
                  currency_code: bundle.currency_code || "AUD",
                })}
              </span>
            )}
          </div>
          <span className="text-[10px] font-mono text-text-muted">
            AUD Incl. 10% GST
          </span>
        </div>

        <button
          type="button"
          disabled={!regionId}
          onClick={handleAddBundle}
          data-testid={`add-bundle-${bundle.id}`}
          className="inline-flex h-9 items-center gap-1.5 rounded-control bg-corewave-blue hover:bg-corewave-blue-hover px-3.5 text-xs font-semibold text-white transition-colors disabled:opacity-50"
        >
          {added ? (
            <>
              <CheckMini className="w-4 h-4" />
              <span>Added</span>
            </>
          ) : (
            <>
              <ShoppingBag className="w-3.5 h-3.5" />
              <span>Add Bundle</span>
            </>
          )}
        </button>
      </div>
    </article>
  )
}
