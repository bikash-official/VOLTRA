import {
  listStoreComparisonAttributes,
  type StoreComparableAttribute,
} from "@/lib/data/phase-10-4e"
import { listProducts } from "@/lib/data/products"
import { getRegion } from "@/lib/data/regions"
import { PageTransition } from "@/lib/motion"
import CompareClient from "@/modules/content/components/compare-client"
import { Metadata } from "next"
import { Suspense } from "react"

export const dynamic = "force-dynamic"

export const metadata: Metadata = {
  title: "Compare Hardware Specifications",
  description:
    "Compare up to 4 CoreWave computer hardware products side by side in AUD including specs, stock status, and pricing.",
}

export default async function ComparePage(props: {
  params: Promise<{ countryCode: string }>
  searchParams: Promise<{ compare?: string }>
}) {
  const [{ countryCode }, { compare }] = await Promise.all([
    props.params,
    props.searchParams,
  ])

  const requestedHandles = Array.from(
    new Set(
      (compare ?? "")
        .split(",")
        .map((h) => h.trim())
        .filter(Boolean)
        .slice(0, 4)
    )
  )

  const [region, productsResult, comparisonAttributes] = await Promise.all([
    getRegion(countryCode).catch(() => null),
    listProducts({
      countryCode,
      queryParams: {
        limit: 40,
        fields: "*variants.calculated_price,+variants.inventory_quantity,+metadata,*categories",
      },
    }).catch(() => ({ response: { products: [], count: 0 } })),
    listStoreComparisonAttributes().catch(
      () => [] as StoreComparableAttribute[]
    ),
  ])

  const allProducts = productsResult.response.products ?? []
  const byHandle = new Map(allProducts.map((p) => [p.handle, p]))
  const selectedProducts = requestedHandles
    .map((h) => byHandle.get(h))
    .filter((p): p is NonNullable<typeof p> => Boolean(p))

  return (
    <PageTransition className="bg-surface-subtle min-h-[75vh] py-10 small:py-14">
      <div className="content-container flex flex-col gap-6">
        <div>
          <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-corewave-blue">
            Side-by-Side Spec Matrix
          </span>
          <h1 className="mt-1.5 text-2xl small:text-3xl font-bold text-corewave-graphite">
            Compare Hardware
          </h1>
          <p className="mt-1.5 text-sm text-text-secondary">
            Evaluate admin-configured technical specifications, AUD pricing,
            and Sydney warehouse availability side by side.
          </p>
        </div>

        <Suspense
          fallback={
            <div className="h-64 rounded-card border border-border-subtle bg-surface-page animate-pulse" />
          }
        >
          <CompareClient
            countryCode={countryCode}
            selectedProducts={selectedProducts}
            suggestedProducts={allProducts.slice(0, 8)}
            region={region}
            comparisonAttributes={comparisonAttributes}
          />
        </Suspense>
      </div>
    </PageTransition>
  )
}
