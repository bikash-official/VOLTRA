"use client"

import { CW_EASE_OUT, MotionScaleButton } from "@/lib/motion"
import {
  buildComponentSpecChips,
  evaluateCandidateCompatibility,
  PC_BUILDER_STEPS,
} from "@/lib/pc-builder/compatibility-engine"
import { getProductPrice } from "@/lib/util/get-product-price"
import { getTaxDisplayLabel } from "@/lib/util/money"
import { usePCBuilder } from "@/modules/pc-builder/context/pc-builder-context"
import ProductCard, {
  type StockBadgeTone,
} from "@/modules/products/components/product-card"
import { ChevronLeft, ChevronRight } from "@medusajs/icons"
import { HttpTypes } from "@medusajs/types"
import { AnimatePresence, m, useReducedMotion } from "motion/react"
import { useState } from "react"

function getProductStockDisplay(variant?: HttpTypes.StoreProductVariant | null): {
  stockTone: StockBadgeTone
  stockLabel: string
  canPurchase: boolean
} {
  if (!variant) {
    return {
      stockTone: "out_of_stock",
      stockLabel: "Out of Stock",
      canPurchase: false,
    }
  }

  const unmanaged = variant.manage_inventory === false
  const allowBackorder = variant.allow_backorder === true
  const qty = variant.inventory_quantity ?? 0

  if (unmanaged || qty > 10) {
    return {
      stockTone: "in_stock",
      stockLabel: unmanaged ? "In Stock" : `In Stock (${qty})`,
      canPurchase: true,
    }
  }
  if (qty > 0) {
    return {
      stockTone: "supplier",
      stockLabel: `Low Stock (${qty})`,
      canPurchase: true,
    }
  }
  if (allowBackorder) {
    return {
      stockTone: "supplier",
      stockLabel: "Supplier / ETA",
      canPurchase: true,
    }
  }

  return {
    stockTone: "out_of_stock",
    stockLabel: "Out of Stock",
    canPurchase: false,
  }
}

export function ComponentPicker({
  currencyCode,
}: {
  currencyCode: string
}) {
  const {
    currentBuild,
    activeSlot,
    stepDirection,
    goToPreviousStep,
    goToNextStep,
    selectComponent,
    removeComponent,
    productsBySlot,
  } = usePCBuilder()

  const shouldReduceMotion = useReducedMotion()
  const [hideIncompatible, setHideIncompatible] = useState(false)
  const [variantChoiceByProduct, setVariantChoiceByProduct] = useState<
    Record<string, string>
  >({})

  const activeStepIndex = PC_BUILDER_STEPS.findIndex(
    (s) => s.slot === activeSlot
  )
  const activeStep = PC_BUILDER_STEPS[activeStepIndex] ?? PC_BUILDER_STEPS[0]
  const rawProducts = productsBySlot[activeSlot] ?? []
  const currentSelection = currentBuild[activeSlot]

  const evaluatedProducts = rawProducts.map((product) => {
    const chosenVariantId =
      variantChoiceByProduct[product.id] ??
      (currentSelection?.product.id === product.id
        ? currentSelection.variant.id
        : product.variants?.[0]?.id)

    const activeVariant =
      product.variants?.find((v) => v.id === chosenVariantId) ??
      product.variants?.[0]

    const evaluation = evaluateCandidateCompatibility(
      currentBuild,
      activeSlot,
      product,
      activeVariant
    )

    const isSelected =
      currentSelection?.product.id === product.id &&
      currentSelection?.variant.id === activeVariant?.id

    return {
      product,
      activeVariant,
      evaluation,
      isSelected,
    }
  })

  const displayedProducts = hideIncompatible
    ? evaluatedProducts.filter(
        (item) =>
          item.isSelected || item.evaluation.status !== "incompatible"
      )
    : evaluatedProducts

  const incompatibleCount = evaluatedProducts.filter(
    (item) => item.evaluation.status === "incompatible"
  ).length

  return (
    <section
      role="tabpanel"
      id={`pc-step-panel-${activeSlot}`}
      aria-labelledby={`pc-step-tab-${activeSlot}`}
      className="flex flex-col gap-4"
    >
      {/* Active Step Header Bar */}
      <div className="rounded-card border border-border-subtle bg-surface-page p-4 small:p-5 shadow-card-rest flex flex-col gap-3">
        <div className="flex flex-col tablet:flex-row tablet:items-center justify-between gap-3">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-corewave-cyan-hover font-semibold">
              Step {activeStep.stepNumber} of {PC_BUILDER_STEPS.length}
            </p>
            <h2 className="text-xl font-bold text-corewave-graphite mt-0.5">
              {activeStep.label}
            </h2>
            <p className="text-xs text-text-secondary mt-1">
              {activeStep.description}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <label className="inline-flex items-center gap-2 rounded-control border border-border-subtle bg-surface-subtle px-3 py-1.5 text-xs font-medium text-corewave-graphite cursor-pointer focus-within:ring-2 focus-within:ring-border-focus">
              <input
                type="checkbox"
                checked={hideIncompatible}
                onChange={(e) => setHideIncompatible(e.target.checked)}
                className="rounded border-border-strong text-corewave-blue focus:ring-corewave-blue"
              />
              <span>
                Hide incompatible{" "}
                <span className="font-mono text-text-muted tabular-nums">
                  ({incompatibleCount})
                </span>
              </span>
            </label>

            <div className="flex items-center gap-1.5">
              <MotionScaleButton
                type="button"
                onClick={goToPreviousStep}
                disabled={activeStepIndex <= 0}
                className="inline-flex h-9 items-center gap-1 rounded-control border border-border-subtle bg-surface-page px-3 text-xs font-semibold text-corewave-graphite hover:bg-surface-subtle disabled:opacity-40 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
              >
                <ChevronLeft className="w-4 h-4" />
                <span>
                  Prev<span className="sr-only">ious builder step</span>
                </span>
              </MotionScaleButton>
              <MotionScaleButton
                type="button"
                onClick={goToNextStep}
                disabled={activeStepIndex >= PC_BUILDER_STEPS.length - 1}
                className="inline-flex h-9 items-center gap-1 rounded-control bg-corewave-graphite hover:bg-corewave-navy px-3 text-xs font-semibold text-white disabled:opacity-40 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
              >
                <span>
                  Next<span className="sr-only"> builder step</span>
                </span>
                <ChevronRight className="w-4 h-4" />
              </MotionScaleButton>
            </div>
          </div>
        </div>
      </div>

      {/* Animated Horizontal Step Grid */}
      <AnimatePresence mode="wait" initial={false} custom={stepDirection}>
        <m.div
          key={activeSlot}
          custom={stepDirection}
          initial={
            shouldReduceMotion
              ? false
              : { opacity: 0, x: stepDirection * 24 }
          }
          animate={{ opacity: 1, x: 0 }}
          exit={
            shouldReduceMotion
              ? undefined
              : { opacity: 0, x: stepDirection * -24 }
          }
          transition={{ duration: 0.22, ease: CW_EASE_OUT }}
        >
          {displayedProducts.length === 0 ? (
            <div className="rounded-card border border-dashed border-border-subtle bg-surface-page p-10 text-center">
              <p className="text-sm font-semibold text-corewave-graphite">
                No compatible {activeStep.shortLabel} options match your current
                selection.
              </p>
              <p className="text-xs text-text-secondary mt-1">
                Uncheck &quot;Hide incompatible&quot; above to view all parts
                and see exact mismatch explanations.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 tablet:grid-cols-2 desktop:grid-cols-3 gap-4">
              {displayedProducts.map(
                ({ product, activeVariant, evaluation, isSelected }, idx) => {
                  const { variantPrice, cheapestPrice } = getProductPrice({
                    product,
                    variantId: activeVariant?.id,
                  })
                  const displayPrice = variantPrice ?? cheapestPrice
                  const isOnSale = displayPrice?.price_type === "sale"
                  const discountPercentage =
                    Number(displayPrice?.percentage_diff ?? 0) || 0

                  const taxLabel = displayPrice
                    ? getTaxDisplayLabel({
                        currencyCode: displayPrice.currency_code,
                        isTaxInclusive: displayPrice.is_tax_inclusive,
                      })
                    : null

                  const { stockTone, stockLabel, canPurchase } =
                    getProductStockDisplay(activeVariant)

                  const brandName =
                    typeof product.metadata?.brand === "string" &&
                    product.metadata.brand.trim()
                      ? product.metadata.brand.trim()
                      : product.categories?.[0]?.name || "CoreWave"

                  const specChips = buildComponentSpecChips(
                    activeSlot,
                    product,
                    activeVariant
                  )

                  return (
                    <ProductCard
                      key={product.id}
                      id={product.id}
                      title={product.title}
                      handle={product.handle}
                      thumbnail={product.thumbnail}
                      brand={brandName}
                      sku={activeVariant?.sku || null}
                      priority={idx < 2}
                      formattedPrice={displayPrice?.calculated_price ?? null}
                      formattedOriginalPrice={
                        displayPrice?.original_price ?? null
                      }
                      isOnSale={isOnSale}
                      discountPercentage={discountPercentage}
                      taxLabel={taxLabel}
                      stockLabel={stockLabel}
                      stockTone={stockTone}
                      pcBuilder={{
                        selected: isSelected,
                        compatibilityStatus: evaluation.status,
                        compatibilityReason: evaluation.summary,
                        specChips,
                        variants: product.variants ?? [],
                        selectedVariantId: activeVariant?.id,
                        onSelectVariant: (variantId) => {
                          setVariantChoiceByProduct((prev) => ({
                            ...prev,
                            [product.id]: variantId,
                          }))
                          if (currentSelection?.product.id === product.id) {
                            const nextVar = product.variants?.find(
                              (v) => v.id === variantId
                            )
                            if (nextVar) {
                              selectComponent(activeSlot, product, nextVar)
                            }
                          }
                        },
                        onSelect: () => {
                          if (!activeVariant) return
                          selectComponent(activeSlot, product, activeVariant)
                        },
                        onRemove: () => removeComponent(activeSlot),
                        disableSelect: !canPurchase && !isSelected,
                      }}
                    />
                  )
                }
              )}
            </div>
          )}
        </m.div>
      </AnimatePresence>
    </section>
  )
}
