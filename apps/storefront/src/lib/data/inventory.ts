import { sdk } from "@/lib/config"
import { HttpTypes } from "@medusajs/types"

export type AvailabilityState =
  | "IN_STOCK_FAST"
  | "IN_STOCK_AT_PARTNER"
  | "SUPPLIER_CONFIRMED"
  | "SUPPLIER_PENDING"
  | "PREORDER"
  | "BACKORDER"
  | "NOTIFY_ME"
  | "DISCONTINUED"

export interface StorefrontVariantAvailability {
  variant_id: string
  sku: string | null
  state: AvailabilityState
  tone: "in_stock" | "supplier" | "out_of_stock"
  label: string
  subtext: string
  can_purchase: boolean
  pickup_eligible: boolean
  pickup_location_name: string | null
  total_stocked: number
  total_reserved: number
  total_net_available: number
  corewave_net_available: number
  partner_net_available: number
  dispatch_business_days: number | null
  carrier_transit_days: number | null
  estimated_delivery_days: number | null
  location_processing_days: number
  supplier_eta_days: number | null
  best_supplier: {
    supplier_id: string
    supplier_name: string | null
    supplier_sku: string | null
    supplier_availability: string
    supplier_eta_days: number | null
  } | null
  condition: {
    condition_category: "new" | "open_box" | "refurbished"
    open_box_grade: "A" | "B" | "C" | null
    refurb_grade: "A" | "B" | "C" | null
    condition_note: string | null
    warranty_months: number
  }
}

export interface StorefrontCartDispatchEta {
  max_dispatch_business_days: number
  max_carrier_transit_days: number
  estimated_delivery_business_days: number
  pickup_eligible: boolean
  pickup_ineligible_reason: string | null
  limiting_state: AvailabilityState
  promise_label: string
}

export async function fetchVariantsAvailability(
  variantIds: string[],
  options: { postalCode?: string | null; countryCode?: string } = {}
): Promise<Record<string, StorefrontVariantAvailability>> {
  const uniqueIds = Array.from(new Set(variantIds.filter(Boolean)))
  if (uniqueIds.length === 0) return {}

  try {
    const data = await sdk.client.fetch<{
      variants?: Record<string, StorefrontVariantAvailability>
    }>("/store/inventory/availability", {
      method: "GET",
      query: {
        variant_ids: uniqueIds.join(","),
        ...(options.postalCode ? { postal_code: options.postalCode } : {}),
        ...(options.countryCode ? { country_code: options.countryCode } : {}),
      },
      cache: "no-store",
    })
    return data?.variants ?? {}
  } catch {
    return {}
  }
}

export async function enrichProductsWithAvailability(
  products: HttpTypes.StoreProduct[]
): Promise<HttpTypes.StoreProduct[]> {
  if (!products.length) return products

  const variantIds = Array.from(
    new Set(
      products.flatMap((p) =>
        (p.variants ?? []).map((v) => v?.id).filter((id): id is string => Boolean(id))
      )
    )
  )

  if (!variantIds.length) return products

  const availMap = await fetchVariantsAvailability(variantIds)
  if (!Object.keys(availMap).length) return products

  return products.map((product) => ({
    ...product,
    variants: (product.variants ?? []).map((variant) => {
      const resolved = availMap[variant.id]
      if (!resolved) return variant
      return {
        ...variant,
        inventory_quantity: resolved.total_net_available,
        metadata: {
          ...(variant.metadata ?? {}),
          _corewave_availability: resolved,
          condition_grade:
            resolved.condition.condition_category === "open_box" &&
            resolved.condition.open_box_grade
              ? `open_box_grade_${resolved.condition.open_box_grade.toLowerCase()}`
              : resolved.condition.condition_category === "refurbished" &&
                  resolved.condition.refurb_grade
                ? `refurb_grade_${resolved.condition.refurb_grade.toLowerCase()}`
                : (variant.metadata?.condition_grade ?? "new"),
          condition_note:
            resolved.condition.condition_note ??
            (variant.metadata?.condition_note ?? null),
          warranty_months:
            resolved.condition.warranty_months ??
            (variant.metadata?.warranty_months ?? 12),
        },
      }
    }),
  }))
}
