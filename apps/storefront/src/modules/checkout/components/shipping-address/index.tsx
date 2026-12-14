"use client"

import { setShippingAddress } from "@/lib/data/cart"
import { MotionScaleButton } from "@/lib/motion"
import {
  extractAddressValuesFromFormData,
  validateAddressFields,
} from "@/lib/util/address-validation"
import ErrorMessage from "@/modules/checkout/components/error-message"
import ShippingAddressForm from "@/modules/checkout/components/shipping-address-form"
import Divider from "@/modules/common/components/divider"
import Spinner from "@/modules/common/icons/spinner"
import { B2BCart, B2BCustomer } from "@/types"
import { ApprovalStatusType } from "@/types/approval"
import { CheckCircleSolid } from "@medusajs/icons"
import { Container, Heading, Text } from "@medusajs/ui"
import { usePathname, useRouter, useSearchParams } from "next/navigation"
import { useCallback, useState } from "react"

const ShippingAddress = ({
  cart,
  customer,
}: {
  cart: B2BCart | null
  customer: B2BCustomer | null
}) => {
  const searchParams = useSearchParams()
  const router = useRouter()
  const pathname = usePathname()
  const [error, setError] = useState<string | null>(null)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [isSubmitting, setIsSubmitting] = useState(false)

  const isOpen =
    searchParams.get("step") === "shipping-address" ||
    (!searchParams.get("step") && !cart?.shipping_address?.address_1)

  const cartApprovalStatus = cart?.approval_status?.status
  const hasAddress = Boolean(cart?.shipping_address?.address_1)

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
    router.push(
      pathname + "?" + createQueryString("step", "shipping-address"),
      { scroll: false }
    )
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
    const values = extractAddressValuesFromFormData(
      formData,
      "shipping_address"
    )
    const validationErrors = validateAddressFields(values, "shipping_address", {
      requireEmail: !customer && !cart?.email,
    })

    if (Object.keys(validationErrors).length > 0) {
      setFieldErrors(validationErrors)
      return
    }

    setFieldErrors({})
    setIsSubmitting(true)
    try {
      await setShippingAddress(formData)
      router.push(
        pathname + "?" + createQueryString("step", "billing-address"),
        { scroll: false }
      )
    } catch (err: any) {
      setError(err?.message || "Failed to save shipping address.")
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <Container className="rounded-card border border-border-subtle bg-surface-page p-5 small:p-6 shadow-card-rest">
      <div className="flex flex-col gap-y-3">
        <div className="flex flex-row items-center justify-between w-full gap-3">
          <Heading
            level="h2"
            className="flex flex-row text-lg small:text-xl font-bold text-corewave-graphite gap-x-2.5 items-center"
          >
            <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-corewave-graphite text-white text-xs font-mono">
              1
            </span>
            <span>Shipping Address</span>
            {!isOpen && hasAddress && (
              <CheckCircleSolid className="text-status-stock" />
            )}
          </Heading>

          {!isOpen &&
            cart?.shipping_address &&
            cartApprovalStatus !== ApprovalStatusType.PENDING && (
              <button
                type="button"
                onClick={handleEdit}
                className="text-sm font-semibold text-corewave-blue hover:text-corewave-blue-hover rounded-control px-2 py-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
                data-testid="edit-address-button"
              >
                Edit
              </button>
            )}
        </div>

        {(isOpen || hasAddress) && <Divider />}

        {isOpen ? (
          <form onSubmit={handleSubmit} noValidate>
            <div className="pt-1 pb-2">
              <ShippingAddressForm
                customer={customer}
                cart={cart}
                fieldErrors={fieldErrors}
                onClearFieldError={handleClearFieldError}
              />
              <div className="flex flex-col gap-y-2 items-end mt-6">
                <MotionScaleButton
                  type="submit"
                  disabled={isSubmitting}
                  className="h-10 px-6 rounded-control bg-corewave-blue hover:bg-corewave-blue-hover text-white font-semibold text-sm inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
                  data-testid="submit-address-button"
                >
                  {isSubmitting ? (
                    <>
                      <Spinner />
                      <span>Saving address...</span>
                    </>
                  ) : (
                    "Continue to Billing"
                  )}
                </MotionScaleButton>
                <ErrorMessage
                  error={error}
                  data-testid="address-error-message"
                />
              </div>
            </div>
          </form>
        ) : hasAddress ? (
          <div className="text-sm pt-1" data-testid="shipping-address-summary">
            <Text className="text-text-secondary leading-relaxed">
              <span className="font-semibold text-corewave-graphite">
                {cart?.shipping_address?.first_name}{" "}
                {cart?.shipping_address?.last_name}
              </span>
              {cart?.shipping_address?.company
                ? ` · ${cart.shipping_address.company}`
                : ""}
              <br />
              {cart?.shipping_address?.address_1},{" "}
              {cart?.shipping_address?.city}{" "}
              {cart?.shipping_address?.province}{" "}
              {cart?.shipping_address?.postal_code},{" "}
              {cart?.shipping_address?.country_code?.toUpperCase()}
              {cart?.shipping_address?.phone
                ? ` · ${cart.shipping_address.phone}`
                : ""}
            </Text>
          </div>
        ) : null}
      </div>
    </Container>
  )
}

export default ShippingAddress
