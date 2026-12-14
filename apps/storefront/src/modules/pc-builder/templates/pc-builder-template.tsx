"use client"

import type { PCBuilderSelectableSlot } from "@/lib/pc-builder/compatibility-engine"
import { BuildSummaryPanel } from "@/modules/pc-builder/components/build-summary-panel"
import { ComponentPicker } from "@/modules/pc-builder/components/component-picker"
import { StepSelector } from "@/modules/pc-builder/components/step-selector"
import { PCBuilderProvider } from "@/modules/pc-builder/context/pc-builder-context"
import { HttpTypes } from "@medusajs/types"

export function PCBuilderTemplate({
  productsBySlot,
  regionId,
  currencyCode,
  initialBuildParam,
}: {
  productsBySlot: Record<PCBuilderSelectableSlot, HttpTypes.StoreProduct[]>
  regionId: string
  currencyCode: string
  initialBuildParam?: string
}) {
  return (
    <PCBuilderProvider
      productsBySlot={productsBySlot}
      regionId={regionId}
      initialBuildParam={initialBuildParam}
    >
      <div className="flex flex-col gap-6">
        {/* 8-Step Horizontal Navigation */}
        <StepSelector />

        {/* Main Builder Workspace + Sticky Build Summary */}
        <div className="grid grid-cols-1 small:grid-cols-[1fr_380px] gap-6 items-start">
          <div className="flex flex-col gap-4 min-w-0">
            <div className="small:hidden">
              <BuildSummaryPanel currencyCode={currencyCode} />
            </div>
            <ComponentPicker currencyCode={currencyCode} />
          </div>

          <div className="hidden small:block">
            <BuildSummaryPanel currencyCode={currencyCode} />
          </div>
        </div>
      </div>
    </PCBuilderProvider>
  )
}

export default PCBuilderTemplate
