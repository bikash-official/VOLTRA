"use client"

import { PC_BUILDER_STEPS } from "@/lib/pc-builder/compatibility-engine"
import { usePCBuilder } from "@/modules/pc-builder/context/pc-builder-context"
import { CheckCircleSolid, ExclamationCircle } from "@medusajs/icons"
import { clx } from "@medusajs/ui"

export function StepSelector() {
  const { currentBuild, activeSlot, setActiveSlot } = usePCBuilder()

  const errorSlots = new Set(
    currentBuild.compatibilityIssues
      .filter((issue) => issue.severity === "error")
      .flatMap((issue) => issue.relatedSlots ?? [])
  )

  return (
    <div
      role="tablist"
      aria-label="Custom PC Builder component steps"
      className="grid grid-cols-2 mobile:grid-cols-4 small:grid-cols-8 gap-2"
    >
      {PC_BUILDER_STEPS.map((step) => {
        const isActive = activeSlot === step.slot
        const selected = currentBuild[step.slot]
        const hasError = errorSlots.has(step.slot)

        return (
          <button
            key={step.slot}
            type="button"
            role="tab"
            id={`pc-step-tab-${step.slot}`}
            aria-selected={isActive}
            aria-controls={`pc-step-panel-${step.slot}`}
            onClick={() => setActiveSlot(step.slot)}
            className={clx(
              "group relative flex flex-col justify-between rounded-control border p-3 text-left transition-all duration-micro focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus",
              isActive
                ? "border-corewave-cyan bg-corewave-graphite text-white shadow-sm ring-1 ring-corewave-cyan"
                : hasError
                ? "border-status-oos/50 bg-status-oos-bg/50 text-corewave-graphite hover:border-status-oos"
                : selected
                ? "border-corewave-cyan/50 bg-surface-page text-corewave-graphite hover:border-corewave-cyan"
                : "border-border-subtle bg-surface-page text-corewave-graphite hover:border-border-strong"
            )}
          >
            <div className="flex items-center justify-between gap-1 w-full">
              <span
                className={clx(
                  "font-mono text-[10px] font-bold uppercase tracking-wider",
                  isActive ? "text-corewave-cyan" : "text-text-muted"
                )}
              >
                0{step.stepNumber}
              </span>
              {hasError ? (
                <ExclamationCircle
                  className="w-3.5 h-3.5 text-status-oos shrink-0"
                  aria-hidden="true"
                />
              ) : selected ? (
                <CheckCircleSolid
                  className={clx(
                    "w-3.5 h-3.5 shrink-0",
                    isActive ? "text-corewave-cyan" : "text-status-stock"
                  )}
                  aria-hidden="true"
                />
              ) : (
                <span
                  className={clx(
                    "h-2 w-2 rounded-full",
                    isActive ? "bg-corewave-cyan" : "bg-neutral-300"
                  )}
                  aria-hidden="true"
                />
              )}
            </div>

            <span className="mt-1.5 text-xs font-semibold truncate">
              {step.shortLabel}
            </span>
          </button>
        )
      })}
    </div>
  )
}
