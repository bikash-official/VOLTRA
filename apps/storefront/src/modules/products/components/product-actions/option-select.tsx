"use client"

import { MotionScaleButton } from "@/lib/motion"
import { HttpTypes } from "@medusajs/types"
import { clx } from "@medusajs/ui"
import React from "react"

type OptionSelectProps = {
  option: HttpTypes.StoreProductOption
  current: string | undefined
  updateOption: (title: string, value: string) => void
  title: string
  disabled: boolean
  "data-testid"?: string
}

const OptionSelect: React.FC<OptionSelectProps> = ({
  option,
  current,
  updateOption,
  title,
  "data-testid": dataTestId,
  disabled,
}) => {
  const filteredOptions = (option.values ?? [])
    .map((v) => v.value)
    .filter(Boolean)

  if (filteredOptions.length === 0) return null

  return (
    <div className="flex flex-col gap-2">
      <span className="text-xs font-semibold uppercase tracking-wider text-neutral-500">
        {title}
      </span>
      <div
        className="flex flex-wrap gap-2"
        data-testid={dataTestId}
      >
        {filteredOptions.map((v) => {
          const isSelected = v === current
          return (
            <MotionScaleButton
              type="button"
              onClick={() => updateOption(option.title ?? "", v ?? "")}
              key={v}
              disabled={disabled}
              aria-pressed={isSelected}
              data-testid="option-button"
              className={clx(
                "min-h-[38px] rounded-control border px-3.5 py-1.5 text-xs font-medium transition-colors duration-micro focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus",
                isSelected
                  ? "border-corewave-blue bg-corewave-blue-soft text-corewave-blue font-semibold"
                  : "border-border-subtle bg-surface-subtle text-corewave-graphite hover:border-border-strong hover:bg-white"
              )}
            >
              {v}
            </MotionScaleButton>
          )
        })}
      </div>
    </div>
  )
}

export default OptionSelect
