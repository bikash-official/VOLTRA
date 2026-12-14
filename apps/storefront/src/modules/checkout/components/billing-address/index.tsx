"use client"

import { setBillingAddress, updateCart } from "@/lib/data/cart"
import { VT_EASE_EXPO, MotionScaleButton } from "@/lib/motion"
import {
  extractAddressValuesFromFormData,
  validateAddressFields,
} from "@/lib/util/address-validation"
import compareAddresses from "@/lib/util/compare-addresses"
import BillingAddressForm from "@/modules/checkout/components/billing-address-form"
import ErrorMessage from "@/modules/checkout/components/error-message"
import CheckboxWithLabel from "@/modules/common/components/checkbox"
import Divider from "@/modules/common/components/divider"
import Spinner from "@/modules/common/icons/spinner"
import { B2BCart } from "@/types"
import { ApprovalStatusType } from "@/types/approval"
import { CheckCircleSolid } from "@medusajs/icons"
import { clx, Container, Heading, Text, useToggleState } from "@medusajs/ui"
import { AnimatePresence, m } from "motion/react"
import { usePathname, useRouter, useSearchParams } from "next/navigation"
import { useCallback, useState } from "react"

const BillingAddress = ({ cart }: { cart: B2BCart | null }) => {
  const searchParams = useSearchParams()
  const router = useRouter()
  const pathname = usePathname()

  const [error, setError] = useState<string | null>(null)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [isSubmitting, setIsSubmitting] = useState(false)

  const isOpen = searchParams.get("step") === "billing-address"
  const cartApprovalStatus = cart?.approval_status?.status

  const { state: sameAsBilling, toggle: toggleSameAsBilling } = useToggleState(
    cart?.shipping_address && cart?.billing_address
      ? compareAddresses(cart?.shipping_address, cart?.billing_address)
      : false
  )

  const createQueryString = useCallback(
    (name: string, value: string) => {
      const params = new URLSearchParams(searchParams)
      params.set(name, value)
      return params.toString()
    },
    [searchParams]
  )

  const handleEdit = () => {
    setError(null)
    setFieldErrors({})
    router.push(pathname + "?" + createQueryString("step", "billing-address"), {
      scroll: false,
    })
  }

  const handleToggleSameAsBilling = async () => {
    const nextValue = !sameAsBilling
    toggleSameAsBilling()
    setError(null)
    setFieldErrors({})

    if (!nextValue) {
      handleEdit()
      return
    }

    if (nextValue && cart?.shipping_address) {
      setIsSubmitting(true)
      try {
        const {
          id: _id,
          created_at: _createdAt,
          updated_at: _updatedAt,
          metadata: _metadata,
          ...billing_address
        } = cart.shipping_address as any
        await updateCart({ billing_address })
        router.push(pathname + "?step=delivery", { scroll: false })
      } catch (err: any) {
        setError(err?.message || "Failed to copy shipping address.")
      } finally {
        setIsSubmitting(false)
      }
    }
  }

  const handleClearFieldError = (field: string) => {
    setFieldErrors((prev) => {
      if (!prev[field]) return prev
      const next = { ...prev }
      delete next[field]
      return next
    })
  }

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setError(null)

    const formData = new FormData(e.currentTarget)
    const values = extractAddressValuesFromFormData(formData, "billing_address")
    const validationErrors = validateAddressFields(values, "billing_address")

    if (Object.keys(validationErrors).length > 0) {
      setFieldErrors(validationErrors)
      return
    }

    setFieldErrors({})
    setIsSubmitting(true)
    try {
      await setBillingAddress(formData)
      router.push(pathname + "?step=delivery", { scroll: false })
    } catch (err: any) {
      setError(err?.message || "Failed to save billing address.")
    } finally {
      setIsSubmitting(false)
    }
  }

  const hasBillingAddress = Boolean(
    cart?.billing_address?.address_1 && cart?.billing_address?.first_name
  )

  return (
    <Container className="rounded-card border border-border-subtle bg-surface-page p-5 small:p-6 shadow-card-rest">
      <div className="flex flex-col gap-y-3">
        <div className="flex small:flex-row flex-col small:items-center justify-between w-full gap-3">
          <div className="flex gap-x-2.5 items-center">
            <Heading
              level="h2"
              className={clx(
                "flex flex-row text-lg small:text-xl font-bold text-voltra-dark gap-x-2.5 items-center",
                {
                  "opacity-50 pointer-events-none select-none":
                    !isOpen && !hasBillingAddress,
                }
              )}
            >
              <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-voltra-dark text-white text-xs font-mono">
                2
              </span>
              <span>Billing Address</span>
            </Heading>
            {!isOpen && hasBillingAddress && (
              <CheckCircleSolid className="text-status-stock" />
            )}
          </div>

          <div className="flex items-center gap-4">
            {cart?.shipping_address?.address_1 && (
              <CheckboxWithLabel
                disabled={
                  cartApprovalStatus === ApprovalStatusType.PENDING ||
                  isSubmitting
                }
                label="Same as shipping address"
                name="same_as_billing"
                checked={sameAsBilling}
                onChange={handleToggleSameAsBilling}
                data-testid="billing-address-checkbox"
              />
            )}
            {!isOpen &&
              hasBillingAddress &&
              !sameAsBilling &&
              cartApprovalStatus !== ApprovalStatusType.PENDING && (
                <button
                  type="button"
                  onClick={handleEdit}
                  className="text-sm font-semibold text-voltra-cyan-text hover:text-voltra-cyan-hover rounded-control px-2 py-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
                  data-testid="edit-billing-address-button"
                >
                  Edit
                </button>
              )}
          </div>
        </div>

        {(isOpen || hasBillingAddress) && <Divider />}

        <AnimatePresence initial={false} mode="wait">
          {isOpen ? (
            <m.div
              key="billing-form-panel"
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.24, ease: VT_EASE_EXPO }}
              className="overflow-hidden"
            >
              <form onSubmit={handleSubmit} noValidate>
                <div className="pt-1 pb-2">
                  <BillingAddressForm
                    cart={cart}
                    fieldErrors={fieldErrors}
                    onClearFieldError={handleClearFieldError}
                  />
                  <div className="flex flex-col gap-y-2 items-end mt-6">
                    <MotionScaleButton
                      type="submit"
                      disabled={isSubmitting}
                      className="h-10 px-6 rounded-control bg-voltra-cyan hover:bg-voltra-cyan-hover text-voltra-black font-semibold font-semibold text-sm inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
                      data-testid="submit-address-button"
                    >
                      {isSubmitting ? (
                        <>
                          <Spinner />
                          <span>Saving billing...</span>
                        </>
                      ) : (
                        "Continue to Delivery"
                      )}
                    </MotionScaleButton>
                    <ErrorMessage
                      error={error}
                      data-testid="address-error-message"
                    />
                  </div>
                </div>
              </form>
            </m.div>
          ) : (
            cart &&
            cart.shipping_address?.address_1 &&
            hasBillingAddress && (
              <m.div
                key="billing-summary-panel"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.18, ease: VT_EASE_EXPO }}
                className="text-sm pt-1"
                data-testid="billing-address-summary"
              >
                <Text className="text-text-secondary leading-relaxed">
                  {sameAsBilling ? (
                    <span className="inline-flex items-center gap-2 text-xs font-medium text-status-stock bg-status-stock-bg px-2.5 py-0.5 rounded-full mr-2">
                      Matches shipping address
                    </span>
                  ) : null}
                  <span className="font-semibold text-voltra-dark">
                    {cart.billing_address?.first_name}{" "}
                    {cart.billing_address?.last_name}
                  </span>
                  {cart.billing_address?.company
                    ? ` · ${cart.billing_address.company}`
                    : ""}
                  <br />
                  {cart.billing_address?.address_1},{" "}
                  {cart.billing_address?.city} {cart.billing_address?.province}{" "}
                  {cart.billing_address?.postal_code},{" "}
                  {cart.billing_address?.country_code?.toUpperCase()}
                </Text>
              </m.div>
            )
          )}
        </AnimatePresence>
      </div>
    </Container>
  )
}

export default BillingAddress
