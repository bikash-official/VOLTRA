"use client"

import { addToCart } from "@/lib/data/cart"
import type { StorePrebuiltRecipe } from "@/lib/data/phase-10-4e"
import { convertToLocale } from "@/lib/util/money"
import SafeImage from "@/modules/common/components/safe-image"
import { CheckCircleSolid, ShoppingBag, Tools } from "@medusajs/icons"
import { useRouter } from "next/navigation"
import { useState } from "react"

export default function PrebuiltRecipesShelf({
  recipes,
  countryCode,
}: {
  recipes: StorePrebuiltRecipe[]
  countryCode: string
}) {
  const router = useRouter()
  const [addingId, setAddingId] = useState<string | null>(null)
  const [feedback, setFeedback] = useState<{
    id: string
    ok: boolean
    message: string
  } | null>(null)

  if (recipes.length === 0) {
    return null
  }

  const handleAddPrebuilt = async (recipe: StorePrebuiltRecipe) => {
    if (!recipe.variant_id) return
    setAddingId(recipe.id)
    setFeedback(null)
    try {
      await addToCart({
        variantId: recipe.variant_id,
        quantity: 1,
        countryCode,
        metadata: {
          is_prebuilt: true,
          prebuilt_recipe_id: recipe.id,
        },
      })
      router.refresh()
      setFeedback({
        id: recipe.id,
        ok: true,
        message: "Build added & BOM parts reserved atomically!",
      })
    } catch (err: any) {
      setFeedback({
        id: recipe.id,
        ok: false,
        message:
          err?.message || "Required components do not have sufficient stock.",
      })
    } finally {
      setAddingId(null)
    }
  }

  return (
    <section
      className="flex flex-col gap-4"
      data-testid="prebuilt-recipes-shelf"
    >
      <div className="flex items-center justify-between gap-2">
        <div>
          <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-corewave-blue">
            Sydney Workshop Turnkey Builds
          </span>
          <h2 className="text-xl font-bold text-corewave-graphite">
            Published Prebuilt Systems (BOM Verified)
          </h2>
        </div>
      </div>

      <div className="grid grid-cols-1 small:grid-cols-2 large:grid-cols-3 gap-5">
        {recipes.map((recipe) => {
          const cardFeedback = feedback?.id === recipe.id ? feedback : null
          return (
            <article
              key={recipe.id}
              data-testid={`prebuilt-card-${recipe.handle}`}
              className="rounded-card border border-border-subtle bg-surface-page overflow-hidden shadow-card-rest flex flex-col justify-between"
            >
              <div>
                <div className="relative h-44 w-full bg-corewave-navy overflow-hidden">
                  {recipe.hero_image ? (
                    <SafeImage
                      src={recipe.hero_image}
                      alt={recipe.name}
                      fill
                      sizes="(max-width: 768px) 100vw, 33vw"
                      className="object-cover"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center text-corewave-cyan">
                      <Tools className="w-10 h-10" />
                    </div>
                  )}
                  <span
                    className={`absolute top-3 right-3 rounded-pill px-2.5 py-0.5 text-[11px] font-bold ${
                      recipe.all_components_in_stock
                        ? "bg-status-stock-bg text-status-stock"
                        : "bg-status-oos-bg text-status-oos"
                    }`}
                  >
                    {recipe.all_components_in_stock
                      ? "All Parts In Stock"
                      : "Component Shortfall"}
                  </span>
                </div>

                <div className="p-5 flex flex-col gap-3">
                  <div>
                    <span className="font-mono text-[10px] uppercase tracking-wider text-corewave-blue font-bold">
                      {recipe.category} · {recipe.warranty_months}-Mo AU Warranty
                    </span>
                    <h3 className="mt-1 text-base font-bold text-corewave-graphite">
                      {recipe.name}
                    </h3>
                    {recipe.description && (
                      <p className="mt-1 text-xs text-text-secondary line-clamp-2">
                        {recipe.description}
                      </p>
                    )}
                  </div>

                  <div className="rounded-control bg-surface-subtle p-3 space-y-1">
                    {recipe.items.slice(0, 6).map((item) => (
                      <div
                        key={item.id}
                        className="flex items-center justify-between gap-2 text-[11px]"
                      >
                        <span className="font-mono uppercase font-semibold text-corewave-graphite">
                          {item.slot}
                        </span>
                        <span className="truncate text-text-secondary flex-1 text-right">
                          {item.title} ×{item.qty}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div className="px-5 pb-5 pt-2 border-t border-border-subtle flex flex-col gap-2">
                <div className="flex items-baseline justify-between">
                  <span className="font-mono text-lg font-bold tabular-nums text-corewave-graphite">
                    {convertToLocale({
                      amount: recipe.total_price_aud,
                      currency_code: "aud",
                    })}
                  </span>
                  <span className="text-[11px] text-text-muted">
                    Incl. 10% GST + Assembly
                  </span>
                </div>

                {cardFeedback && (
                  <p
                    className={`text-[11px] font-medium flex items-center gap-1 ${
                      cardFeedback.ok ? "text-status-stock" : "text-rose-700"
                    }`}
                  >
                    {cardFeedback.ok && <CheckCircleSolid className="w-3.5 h-3.5" />}
                    <span>{cardFeedback.message}</span>
                  </p>
                )}

                <button
                  type="button"
                  disabled={
                    addingId === recipe.id ||
                    !recipe.variant_id ||
                    !recipe.all_components_in_stock
                  }
                  onClick={() => handleAddPrebuilt(recipe)}
                  data-testid={`add-prebuilt-cart-${recipe.handle}`}
                  className="w-full h-10 rounded-control bg-corewave-blue hover:bg-corewave-blue-hover text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 disabled:opacity-50 transition-colors"
                >
                  <ShoppingBag className="w-3.5 h-3.5" />
                  <span>
                    {addingId === recipe.id
                      ? "Reserving Parts..."
                      : recipe.all_components_in_stock
                      ? "Add Prebuilt to Cart"
                      : "Component Out of Stock"}
                  </span>
                </button>
              </div>
            </article>
          )
        })}
      </div>
    </section>
  )
}
