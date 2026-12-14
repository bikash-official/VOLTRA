"use client"

import { CW_EASE_OUT, MotionScaleButton } from "@/lib/motion"
import {
  extractHardwareSpecs,
  PC_BUILDER_STEPS,
  PCBuilderSelectableSlot,
} from "@/lib/pc-builder/compatibility-engine"
import { convertToLocale } from "@/lib/util/money"
import Spinner from "@/modules/common/icons/spinner"
import { usePCBuilder } from "@/modules/pc-builder/context/pc-builder-context"
import {
  CheckCircleSolid,
  ChevronDown,
  ExclamationCircle,
  ShoppingBag,
  Trash,
} from "@medusajs/icons"
import { clx } from "@medusajs/ui"
import { AnimatePresence, m } from "motion/react"
import { useEffect, useState } from "react"

function BuildSummaryInner({
  currencyCode,
  onSelectSlot,
}: {
  currencyCode: string
  onSelectSlot?: (slot: PCBuilderSelectableSlot) => void
}) {
  const {
    currentBuild,
    activeSlot,
    setActiveSlot,
    removeComponent,
    clearBuild,
    saveBuild,
    shareBuild,
    addEntireBuildToCart,
    isAddingBuildToCart,
    selectedCount,
    lastSavedAt,
  } = usePCBuilder()

  const errors = currentBuild.compatibilityIssues.filter(
    (issue) => issue.severity === "error"
  )
  const warnings = currentBuild.compatibilityIssues.filter(
    (issue) => issue.severity === "warning"
  )

  const psuSpecs = currentBuild.psu
    ? extractHardwareSpecs(
        currentBuild.psu.product,
        currentBuild.psu.variant
      )
    : null
  const psuCapacity = psuSpecs?.psuWattage ?? null
  const recommendedWattage = Math.ceil(currentBuild.totalWattage * 1.2)
  const wattageRatio =
    psuCapacity && currentBuild.totalWattage > 0
      ? Math.min(
          100,
          Math.round((currentBuild.totalWattage / psuCapacity) * 100)
        )
      : 0

  const bannerTone =
    errors.length > 0
      ? "error"
      : warnings.length > 0
      ? "warning"
      : selectedCount > 0
      ? "ok"
      : "idle"

  return (
    <div className="flex flex-col gap-4">
      {/* Header & Live AUD Price */}
      <div className="flex items-start justify-between gap-3 border-b border-border-subtle pb-4">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-corewave-cyan-hover font-semibold">
            Custom PC Configuration
          </p>
          <h2 className="text-lg font-bold text-corewave-graphite">
            Build Summary
          </h2>
          <p className="text-xs text-text-muted font-mono tabular-nums mt-0.5">
            {selectedCount} / {PC_BUILDER_STEPS.length} core components selected
          </p>
        </div>
        <div className="text-right">
          <span className="block text-[11px] font-mono uppercase text-text-muted">
            Build Total
          </span>
          <span
            data-testid="pc-builder-total-price"
            className="text-xl font-bold text-corewave-graphite font-mono tabular-nums"
          >
            {convertToLocale({
              amount: currentBuild.totalPrice,
              currency_code: currencyCode,
            })}
          </span>
          <span className="block text-[10px] text-text-muted">
            {currencyCode.toUpperCase()} · GST incl.
          </span>
        </div>
      </div>

      {/* Compatibility Status Banner */}
      <div
        role="status"
        aria-live="polite"
        data-testid="pc-builder-compatibility-banner"
        className={clx(
          "rounded-control border p-3.5 text-xs transition-colors",
          bannerTone === "error" &&
            "border-status-oos/40 bg-status-oos-bg text-status-oos",
          bannerTone === "warning" &&
            "border-status-supplier/40 bg-status-supplier-bg text-status-supplier",
          bannerTone === "ok" &&
            "border-status-stock/40 bg-status-stock-bg text-status-stock",
          bannerTone === "idle" &&
            "border-border-subtle bg-surface-subtle text-text-secondary"
        )}
      >
        <div className="flex items-center gap-2 font-bold">
          {bannerTone === "ok" ? (
            <CheckCircleSolid className="w-4 h-4 shrink-0" />
          ) : (
            <ExclamationCircle className="w-4 h-4 shrink-0" />
          )}
          <span>
            {bannerTone === "error"
              ? `Critical Incompatibility (${errors.length})`
              : bannerTone === "warning"
              ? `Warning: Tight Fit / Headroom (${warnings.length})`
              : bannerTone === "ok"
              ? "All Systems Go"
              : "Select components to verify compatibility"}
          </span>
        </div>

        {(errors.length > 0 || warnings.length > 0) && (
          <ul className="mt-2 flex flex-col gap-1.5 text-[11px] leading-snug text-corewave-graphite">
            {[...errors, ...warnings].map((issue) => {
              const targetSlot = issue.relatedSlots?.[0]
              const clickableSlot =
                targetSlot && targetSlot !== "os"
                  ? (targetSlot as PCBuilderSelectableSlot)
                  : null
              return (
                <li key={issue.id} className="flex items-start gap-1.5">
                  <span
                    className={clx(
                      "mt-1 h-1.5 w-1.5 rounded-full shrink-0",
                      issue.severity === "error"
                        ? "bg-status-oos"
                        : "bg-status-supplier"
                    )}
                    aria-hidden="true"
                  />
                  {clickableSlot ? (
                    <button
                      type="button"
                      onClick={() => {
                        setActiveSlot(clickableSlot)
                        onSelectSlot?.(clickableSlot)
                      }}
                      className="text-left hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus rounded"
                    >
                      {issue.message}
                    </button>
                  ) : (
                    <span>{issue.message}</span>
                  )}
                </li>
              )
            })}
          </ul>
        )}
      </div>

      {/* Live Estimated Wattage Bar */}
      <div className="rounded-control border border-border-subtle bg-surface-subtle p-3.5">
        <div className="flex items-center justify-between gap-2 text-xs">
          <span className="font-semibold text-corewave-graphite">
            Estimated Power Draw
          </span>
          <span
            data-testid="pc-builder-wattage"
            className="font-mono font-bold text-corewave-graphite tabular-nums"
          >
            {psuCapacity
              ? `Estimated Draw: ${currentBuild.totalWattage}W / ${psuCapacity}W PSU`
              : `Estimated Draw: ${currentBuild.totalWattage}W`}
          </span>
        </div>
        {psuCapacity ? (
          <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-neutral-200">
            <div
              className={clx(
                "h-full rounded-full transition-all duration-300",
                currentBuild.totalWattage > psuCapacity
                  ? "bg-status-oos"
                  : psuCapacity < recommendedWattage
                  ? "bg-status-supplier"
                  : "bg-status-stock"
              )}
              style={{ width: `${wattageRatio}%` }}
            />
          </div>
        ) : currentBuild.totalWattage > 0 ? (
          <p className="mt-1 text-[11px] font-mono text-text-muted tabular-nums">
            Recommended PSU (with 20% headroom): {recommendedWattage}W+
          </p>
        ) : null}
      </div>

      {/* Selected Component Slots */}
      <div className="flex flex-col gap-1.5">
        {PC_BUILDER_STEPS.map((step) => {
          const sel = currentBuild[step.slot]
          const isStepActive = activeSlot === step.slot
          const slotPrice =
            sel?.variant?.calculated_price?.calculated_amount ?? null

          return (
            <div
              key={step.slot}
              className={clx(
                "flex items-center justify-between gap-2 rounded-control border px-3 py-2 text-xs transition-colors",
                isStepActive
                  ? "border-corewave-blue bg-corewave-blue/5"
                  : "border-border-subtle bg-surface-page"
              )}
            >
              <button
                type="button"
                onClick={() => {
                  setActiveSlot(step.slot)
                  onSelectSlot?.(step.slot)
                }}
                className="flex flex-1 flex-col text-left min-w-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus rounded"
              >
                <span className="font-mono text-[10px] uppercase text-text-muted">
                  {step.shortLabel}
                </span>
                {sel ? (
                  <span className="font-semibold text-corewave-graphite truncate">
                    {sel.product.title}
                  </span>
                ) : (
                  <span className="text-text-muted italic">
                    Select {step.shortLabel}...
                  </span>
                )}
              </button>

              {sel && (
                <div className="flex items-center gap-2 shrink-0">
                  {slotPrice !== null && (
                    <span className="font-mono font-semibold text-corewave-graphite tabular-nums">
                      {convertToLocale({
                        amount: slotPrice,
                        currency_code: currencyCode,
                      })}
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => removeComponent(step.slot)}
                    aria-label={`Remove ${sel.product.title} from ${step.shortLabel}`}
                    className="rounded-control p-1 text-text-muted hover:text-status-oos hover:bg-status-oos-bg/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
                  >
                    <Trash className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </div>
          )
        })}
      </div>

      {/* Primary Cart & Save/Share Actions */}
      <div className="flex flex-col gap-2 pt-2 border-t border-border-subtle">
        <MotionScaleButton
          type="button"
          onClick={addEntireBuildToCart}
          disabled={selectedCount === 0 || errors.length > 0 || isAddingBuildToCart}
          data-testid="pc-builder-add-all-button"
          className="w-full h-11 rounded-control bg-corewave-blue hover:bg-corewave-blue-hover text-white font-semibold text-sm inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
        >
          {isAddingBuildToCart ? (
            <>
              <Spinner />
              <span>Adding {selectedCount} parts...</span>
            </>
          ) : (
            <>
              <ShoppingBag />
              <span>
                Add Entire Build to Cart{" "}
                {selectedCount > 0 ? `(${selectedCount})` : ""}
              </span>
            </>
          )}
        </MotionScaleButton>

        {errors.length > 0 && selectedCount > 0 && (
          <p className="text-[11px] text-status-oos text-center font-medium">
            Resolve critical compatibility errors above before adding build to
            cart.
          </p>
        )}

        <div className="grid grid-cols-3 gap-2">
          <MotionScaleButton
            type="button"
            onClick={saveBuild}
            disabled={selectedCount === 0}
            className="h-9 rounded-control border border-border-subtle bg-surface-page hover:bg-surface-subtle text-xs font-semibold text-corewave-graphite disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
          >
            Save Build
          </MotionScaleButton>
          <MotionScaleButton
            type="button"
            onClick={shareBuild}
            disabled={selectedCount === 0}
            className="h-9 rounded-control border border-border-subtle bg-surface-page hover:bg-surface-subtle text-xs font-semibold text-corewave-graphite disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
          >
            Share Build
          </MotionScaleButton>
          <MotionScaleButton
            type="button"
            onClick={clearBuild}
            disabled={selectedCount === 0}
            className="h-9 rounded-control border border-border-subtle bg-surface-page hover:bg-status-oos-bg/50 text-xs font-semibold text-text-secondary hover:text-status-oos disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
          >
            Clear
          </MotionScaleButton>
        </div>

        {lastSavedAt && (
          <p className="text-[11px] font-mono text-status-stock text-center">
            Saved locally at {lastSavedAt}
          </p>
        )}
      </div>
    </div>
  )
}

export function BuildSummaryPanel({ currencyCode }: { currencyCode: string }) {
  const { currentBuild, selectedCount } = usePCBuilder()
  const [mobileExpanded, setMobileExpanded] = useState(false)
  const [isDesktopViewport, setIsDesktopViewport] = useState(false)

  useEffect(() => {
    const mq = window.matchMedia("(min-width: 1024px)")
    const sync = () => setIsDesktopViewport(mq.matches)
    sync()
    mq.addEventListener("change", sync)
    return () => mq.removeEventListener("change", sync)
  }, [])

  const errorCount = currentBuild.compatibilityIssues.filter(
    (i) => i.severity === "error"
  ).length

  return (
    <>
      {/* Mobile Collapsible Top Build Summary (< small) */}
      <div className="small:hidden rounded-card border border-border-subtle bg-surface-page shadow-card-rest overflow-hidden">
        <button
          type="button"
          onClick={() => setMobileExpanded((prev) => !prev)}
          aria-expanded={mobileExpanded}
          aria-controls="mobile-pc-builder-summary"
          className="w-full flex items-center justify-between gap-3 px-4 py-3.5 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
        >
          <div className="flex items-center gap-2 min-w-0">
            <span className="text-sm font-bold text-corewave-graphite">
              Build Summary
            </span>
            <span className="font-mono text-xs text-text-muted tabular-nums">
              ({selectedCount}/{PC_BUILDER_STEPS.length})
            </span>
            {errorCount > 0 && (
              <span className="rounded-full bg-status-oos-bg px-2 py-0.5 text-[10px] font-bold text-status-oos">
                {errorCount} Error
              </span>
            )}
            <ChevronDown
              className={clx(
                "w-4 h-4 text-text-secondary transition-transform duration-200",
                mobileExpanded && "rotate-180"
              )}
              aria-hidden="true"
            />
          </div>
          <span className="font-mono text-base font-bold text-corewave-graphite tabular-nums">
            {convertToLocale({
              amount: currentBuild.totalPrice,
              currency_code: currencyCode,
            })}
          </span>
        </button>

        <AnimatePresence initial={false}>
          {mobileExpanded && (
            <m.div
              id="mobile-pc-builder-summary"
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.22, ease: CW_EASE_OUT }}
              className="overflow-hidden border-t border-border-subtle"
            >
              <div className="p-4">
                <BuildSummaryInner
                  currencyCode={currencyCode}
                  onSelectSlot={() => setMobileExpanded(false)}
                />
              </div>
            </m.div>
          )}
        </AnimatePresence>
      </div>

      {/* Desktop Sticky Right Panel (avoids hydrating 300-line desktop panel on mobile) */}
      <aside
        aria-label="Custom PC Build Summary"
        className="hidden small:block small:sticky small:top-24 min-h-[540px] rounded-card border border-border-subtle bg-surface-page p-5 shadow-card-rest"
      >
        {isDesktopViewport && <BuildSummaryInner currencyCode={currencyCode} />}
      </aside>
    </>
  )
}
