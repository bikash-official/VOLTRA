"use client"

import { setShippingMethod } from "@/lib/data/cart"
import type { StorefrontCartDispatchEta } from "@/lib/data/inventory"
import { CW_EASE_OUT, MotionScaleButton } from "@/lib/motion"
import { convertToLocale } from "@/lib/util/money"
import ErrorMessage from "@/modules/checkout/components/error-message"
import Divider from "@/modules/common/components/divider"
import Radio from "@/modules/common/components/radio"
import Spinner from "@/modules/common/icons/spinner"
import { ApprovalStatusType, B2BCart } from "@/types"
import { RadioGroup, Radio as RadioGroupOption } from "@headlessui/react"
import { CheckCircleSolid, MapPin, TruckFast } from "@medusajs/icons"
import { HttpTypes } from "@medusajs/types"
import { Container, Heading, Text, clx } from "@medusajs/ui"
import { AnimatePresence, m } from "motion/react"
import { usePathname, useRouter, useSearchParams } from "next/navigation"
import { useEffect, useState } from "react"

type ShippingProps = {
  cart: B2BCart
  availableShippingMethods: HttpTypes.StoreCartShippingOption[] | null
}

function getShippingDisplayMeta(option: HttpTypes.StoreCartShippingOption) {
  const lower = `${option.name || ""} ${option.type?.description || ""}`.toLowerCase()
  const isClickAndCollect =
    lower.includes("click") ||
    lower.includes("collect") ||
    lower.includes("pickup")

  if (isClickAndCollect) {
    return {
      isClickAndCollect: true,
      eta: "Ready in 2–4 hours · Local dev warehouse test",
    }
  }
  if (lower.includes("express")) {
    return {
      isClickAndCollect: false,
      eta: "1–2 business days · Development placeholder rate",
    }
  }
  if (lower.includes("regional") || lower.includes("remote")) {
    return {
      isClickAndCollect: false,
      eta: "5–8 business days · Development placeholder rate",
    }
  }
  return {
    isClickAndCollect: false,
    eta:
      option.type?.description ||
      "3–5 business days · Development placeholder rate",
  }
}

const Shipping: React.FC<ShippingProps> = ({
  cart,
  availableShippingMethods,
}) => {
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [serverEta, setServerEta] = useState<StorefrontCartDispatchEta | null>(
    null
  )

  const searchParams = useSearchParams()
  const router = useRouter()
  const pathname = usePathname()

  const isOpen = searchParams.get("step") === "delivery"
  const cartApprovalStatus = cart?.approval_status?.status

  const selectedShippingMethod = availableShippingMethods?.find(
    (method) => method.id === cart.shipping_methods?.at(-1)?.shipping_option_id
  )

  const selectedMethodId = selectedShippingMethod?.id || ""
  const selectedMeta = selectedShippingMethod
    ? getShippingDisplayMeta(selectedShippingMethod)
    : null

  const handleEdit = () => {
    router.push(pathname + "?step=delivery", { scroll: false })
  }

  const handleSubmit = () => {
    router.push(pathname + "?step=contact-details", { scroll: false })
  }

  const set = async (id: string) => {
    setError(null)
    setIsLoading(true)
    await setShippingMethod({ cartId: cart.id, shippingMethodId: id })
      .catch((err) => {
        setError(err.message)
      })
      .finally(() => {
        setIsLoading(false)
      })
  }

  useEffect(() => {
    setError(null)
    if (!cart?.id) return
    let active = true
    const qs = new URLSearchParams({ cart_id: cart.id })
    if (cart.shipping_address?.postal_code) {
      qs.set("postal_code", cart.shipping_address.postal_code)
    }
    fetch(`/api/storefront/availability?${qs.toString()}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && data?.dispatch_eta) {
          setServerEta(data.dispatch_eta as StorefrontCartDispatchEta)
        }
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [isOpen, cart?.id, cart?.shipping_address?.postal_code])

  return (
    <Container className="rounded-card border border-border-subtle bg-surface-page p-5 small:p-6 shadow-card-rest">
      <div className="flex flex-col gap-y-3">
        <div className="flex flex-row items-center justify-between w-full">
          <Heading
            level="h2"
            className={clx(
              "flex flex-row text-lg small:text-xl font-bold text-corewave-graphite gap-x-2.5 items-center",
              {
                "opacity-50 pointer-events-none select-none":
                  !isOpen && (cart.shipping_methods?.length ?? 0) === 0,
              }
            )}
          >
            <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-corewave-graphite text-white text-xs font-mono">
              3
            </span>
            <span>Delivery Method</span>
            {!isOpen && (cart.shipping_methods?.length ?? 0) > 0 && (
              <CheckCircleSolid className="text-status-stock" />
            )}
          </Heading>
          {!isOpen &&
            cart?.shipping_address &&
            cart?.billing_address &&
            cartApprovalStatus !== ApprovalStatusType.PENDING && (
              <button
                type="button"
                onClick={handleEdit}
                className="text-sm font-semibold text-corewave-blue hover:text-corewave-blue-hover rounded-control px-2 py-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
                data-testid="edit-delivery-button"
              >
                Edit
              </button>
            )}
        </div>

        {(isOpen || (cart && (cart.shipping_methods?.length ?? 0) > 0)) && (
          <Divider />
        )}

        {isOpen ? (
          <div data-testid="delivery-options-container" className="pt-1">
            <RadioGroup
              value={selectedMethodId}
              onChange={set}
              className="flex flex-col gap-2.5"
            >
              {availableShippingMethods?.map((option) => {
                const isSelected = option.id === selectedShippingMethod?.id
                const meta = getShippingDisplayMeta(option)

                return (
                  <RadioGroupOption
                    key={option.id}
                    value={option.id}
                    data-testid="delivery-option-radio"
                    className={clx(
                      "flex items-start justify-between gap-4 cursor-pointer rounded-control border p-4 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus",
                      isSelected
                        ? "border-corewave-blue bg-corewave-blue/5 ring-1 ring-corewave-blue/20"
                        : "border-border-subtle bg-surface-page hover:border-border-strong"
                    )}
                  >
                    <div className="flex items-start gap-3">
                      <div className="pt-0.5">
                        <Radio checked={isSelected} />
                      </div>
                      <div className="flex flex-col gap-0.5">
                        <span className="text-sm font-semibold text-corewave-graphite inline-flex items-center gap-1.5">
                          {meta.isClickAndCollect ? (
                            <MapPin
                              className="w-3.5 h-3.5 text-corewave-cyan-hover shrink-0"
                              aria-hidden="true"
                            />
                          ) : (
                            <TruckFast
                              className="w-3.5 h-3.5 text-corewave-blue shrink-0"
                              aria-hidden="true"
                            />
                          )}
                          <span>{option.name}</span>
                        </span>
                        <span className="text-xs text-text-secondary">
                          {meta.eta}
                        </span>
                      </div>
                    </div>

                    <span
                      className={clx(
                        "text-sm font-semibold tabular-nums shrink-0",
                        option.amount === 0
                          ? "text-status-stock"
                          : "text-corewave-graphite"
                      )}
                    >
                      {option.amount === 0
                        ? "Free"
                        : convertToLocale({
                            amount: option.amount!,
                            currency_code: cart?.currency_code,
                          })}
                    </span>
                  </RadioGroupOption>
                )
              })}
            </RadioGroup>

            <AnimatePresence initial={false}>
              {selectedMeta?.isClickAndCollect && (
                <m.div
                  key="click-and-collect-box"
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.2, ease: CW_EASE_OUT }}
                  className="mt-3 rounded-control border border-corewave-cyan/30 bg-corewave-cyan/5 p-4"
                  data-testid="click-and-collect-instructions"
                >
                  <div className="flex items-start gap-2.5">
                    <MapPin
                      className="w-4 h-4 text-corewave-cyan-hover mt-0.5 shrink-0"
                      aria-hidden="true"
                    />
                    <div className="text-xs leading-relaxed text-corewave-graphite">
                      <p className="font-semibold">
                        Sydney Development Warehouse (Test) — Pickup Instructions
                      </p>
                      <p className="text-text-secondary mt-1">
                        Collect from Unit 1, Test Logistics Park (Dev
                        Placeholder), Sydney NSW 2000. Bring your order number
                        and valid photo ID once confirmation status is ready.
                      </p>
                    </div>
                  </div>
                </m.div>
              )}
            </AnimatePresence>

            {serverEta && (
              <div
                className="rounded-control border border-border-subtle bg-surface-subtle px-3.5 py-2.5 text-xs text-corewave-graphite mb-3"
                data-testid="checkout-server-dispatch-eta"
              >
                <span className="font-semibold">Server Dispatch ETA: </span>
                <span className="font-mono">{serverEta.promise_label}</span>
                {!serverEta.pickup_eligible && serverEta.pickup_ineligible_reason && (
                  <p className="text-text-secondary mt-1">
                    Click &amp; Collect ineligible: {serverEta.pickup_ineligible_reason}
                  </p>
                )}
              </div>
            )}

            <Text className="text-xs text-text-muted pt-3">
              Note: Delivery rates and timeframes shown above are local
              development placeholders using manual fulfillment (no live Australia
              Post or courier API is connected).
            </Text>

            <div className="flex flex-col gap-y-2 items-end mt-4">
              <ErrorMessage
                error={error}
                data-testid="delivery-option-error-message"
              />

              <MotionScaleButton
                type="button"
                onClick={handleSubmit}
                disabled={!cart.shipping_methods?.[0] || isLoading}
                className="h-10 px-6 rounded-control bg-corewave-blue hover:bg-corewave-blue-hover text-white font-semibold text-sm inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
                data-testid="submit-delivery-option-button"
              >
                {isLoading ? (
                  <>
                    <Spinner />
                    <span>Updating shipping...</span>
                  </>
                ) : (
                  "Continue to Contact Details"
                )}
              </MotionScaleButton>
            </div>
          </div>
        ) : (
          cart.shipping_methods &&
          cart.shipping_methods?.length > 0 && (
            <div className="text-sm pt-1">
              <div className="flex items-center justify-between gap-2">
                <Text className="text-text-secondary font-medium">
                  {selectedShippingMethod?.name}
                </Text>
                <Text className="text-corewave-graphite font-semibold tabular-nums">
                  {selectedShippingMethod?.amount === 0
                    ? "Free"
                    : convertToLocale({
                        amount: selectedShippingMethod?.amount!,
                        currency_code: cart?.currency_code,
                      })}
                </Text>
              </div>
              {selectedMeta && (
                <Text className="text-xs text-text-muted mt-0.5">
                  {selectedMeta.eta}
                </Text>
              )}
            </div>
          )
        )}
      </div>
    </Container>
  )
}

export default Shipping
