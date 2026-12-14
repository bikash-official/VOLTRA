"use client"

import {
  applyPromotionCodeWithResult,
  applyPromotions,
} from "@/lib/data/cart"
import { CW_EASE_OUT, MotionScaleButton } from "@/lib/motion"
import { getCartApprovalStatus } from "@/lib/util/get-cart-approval-status"
import { convertToLocale } from "@/lib/util/money"
import Spinner from "@/modules/common/icons/spinner"
import Trash from "@/modules/common/icons/trash"
import { B2BCart } from "@/types"
import { CheckCircle, ExclamationCircle, Tag } from "@medusajs/icons"
import { Badge, Heading, Text } from "@medusajs/ui"
import { AnimatePresence, m } from "motion/react"
import React, { useState } from "react"

type PromotionCodeProps = {
  cart: B2BCart
}

type PromoFeedback =
  | { type: "success"; text: string }
  | { type: "error"; text: string }
  | null

const PromotionCode: React.FC<PromotionCodeProps> = ({ cart }) => {
  const [codeInput, setCodeInput] = useState("")
  const [isApplying, setIsApplying] = useState(false)
  const [removingCode, setRemovingCode] = useState<string | null>(null)
  const [feedback, setFeedback] = useState<PromoFeedback>(null)

  const { promotions = [] } = cart

  const { isPendingAdminApproval, isPendingSalesManagerApproval } =
    getCartApprovalStatus(cart)

  const isPendingApproval =
    isPendingAdminApproval || isPendingSalesManagerApproval

  const existingCodes = promotions
    .map((p) => p.code)
    .filter((code): code is string => Boolean(code))

  const removePromotionCode = async (code: string) => {
    setFeedback(null)
    setRemovingCode(code)
    try {
      const remainingCodes = existingCodes.filter(
        (existing) => existing.toLowerCase() !== code.toLowerCase()
      )
      await applyPromotions(remainingCodes)
    } catch {
      setFeedback({ type: "error", text: "Could not remove promo code." })
    } finally {
      setRemovingCode(null)
    }
  }

  const handleApplyPromo = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const trimmed = codeInput.trim()
    if (!trimmed) {
      setFeedback({ type: "error", text: "Please enter a promotion code." })
      return
    }

    setFeedback(null)
    setIsApplying(true)
    try {
      const result = await applyPromotionCodeWithResult(existingCodes, trimmed)
      if (result.ok) {
        setCodeInput("")
        setFeedback({ type: "success", text: "Code Applied" })
      } else {
        setFeedback({
          type: "error",
          text: result.error || "Invalid Code",
        })
      }
    } finally {
      setIsApplying(false)
    }
  }

  return (
    <div className="w-full flex flex-col gap-y-3">
      {!isPendingApproval && (
        <form onSubmit={handleApplyPromo} className="w-full" noValidate>
          <label
            htmlFor="promotion-input"
            className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-text-secondary mb-2"
          >
            <Tag className="w-3.5 h-3.5 text-corewave-blue" aria-hidden="true" />
            <span>Promo Code</span>
          </label>
          <div className="grid grid-cols-[1fr_auto] w-full gap-2">
            <input
              id="promotion-input"
              name="code"
              type="text"
              value={codeInput}
              onChange={(e) => {
                setCodeInput(e.target.value)
                if (feedback) setFeedback(null)
              }}
              placeholder="Enter promo code"
              disabled={isApplying}
              className="h-10 w-full rounded-control border border-border-subtle bg-surface-page px-3 text-sm text-corewave-graphite placeholder:text-text-muted focus:outline-none focus:border-corewave-blue focus-visible:ring-2 focus-visible:ring-border-focus"
              data-testid="discount-input"
            />
            <MotionScaleButton
              type="submit"
              disabled={isApplying}
              className="h-10 px-4 rounded-control bg-corewave-graphite hover:bg-corewave-navy text-white text-sm font-semibold inline-flex items-center justify-center gap-1.5 transition-colors disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
              data-testid="discount-apply-button"
            >
              {isApplying ? (
                <>
                  <Spinner />
                  <span>Applying</span>
                </>
              ) : (
                "Apply"
              )}
            </MotionScaleButton>
          </div>

          <AnimatePresence initial={false}>
            {feedback && (
              <m.div
                key={`${feedback.type}-${feedback.text}`}
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.18, ease: CW_EASE_OUT }}
                role="status"
                aria-live="polite"
                className={
                  feedback.type === "success"
                    ? "mt-2 flex items-center gap-1.5 text-xs font-semibold text-status-stock"
                    : "mt-2 flex items-center gap-1.5 text-xs font-semibold text-status-oos"
                }
                data-testid={
                  feedback.type === "success"
                    ? "discount-success-message"
                    : "discount-error-message"
                }
              >
                {feedback.type === "success" ? (
                  <CheckCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                ) : (
                  <ExclamationCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                )}
                <span>{feedback.text}</span>
              </m.div>
            )}
          </AnimatePresence>
        </form>
      )}

      {promotions.length > 0 && (
        <div className="w-full flex flex-col gap-y-2 pt-1">
          <Heading className="text-xs font-semibold uppercase tracking-wide text-text-secondary">
            Promotion{promotions.length > 1 ? "s" : ""} applied
          </Heading>

          {promotions.map((promotion) => (
            <div
              key={promotion.id}
              className="flex items-center justify-between w-full gap-2 rounded-control bg-status-stock-bg/60 border border-status-stock/20 px-3 py-2"
              data-testid="discount-row"
            >
              <Text className="flex gap-x-1.5 items-center text-xs min-w-0">
                <span className="truncate font-mono" data-testid="discount-code">
                  <Badge
                    color={promotion.is_automatic ? "green" : "blue"}
                    size="small"
                  >
                    {promotion.code}
                  </Badge>{" "}
                  {promotion.application_method?.value !== undefined &&
                    promotion.application_method.currency_code !== undefined && (
                      <span className="tabular-nums text-text-secondary ml-1">
                        (
                        {promotion.application_method.type === "percentage"
                          ? `${promotion.application_method.value}%`
                          : convertToLocale({
                              amount: promotion.application_method.value,
                              currency_code:
                                promotion.application_method.currency_code,
                            })}
                        )
                      </span>
                    )}
                </span>
              </Text>
              {!promotion.is_automatic && !isPendingApproval && (
                <button
                  type="button"
                  disabled={removingCode === promotion.code}
                  className="flex items-center text-text-muted hover:text-status-oos rounded-control p-1 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
                  onClick={() => {
                    if (!promotion.code) return
                    removePromotionCode(promotion.code)
                  }}
                  data-testid="remove-discount-button"
                >
                  {removingCode === promotion.code ? (
                    <Spinner />
                  ) : (
                    <Trash size={14} />
                  )}
                  <span className="sr-only">
                    Remove discount code from order
                  </span>
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

export default PromotionCode
