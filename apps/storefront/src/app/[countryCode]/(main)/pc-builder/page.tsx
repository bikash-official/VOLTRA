import { listCategories } from "@/lib/data/categories"
import { listProducts } from "@/lib/data/products"
import { getRegion, listRegions } from "@/lib/data/regions"
import {
  PC_BUILDER_STEPS,
  PCBuilderSelectableSlot,
} from "@/lib/pc-builder/compatibility-engine"
import {
  buildBreadcrumbStructuredData,
  toJsonLd,
} from "@/lib/util/product-structured-data"
import { getSiteOrigin } from "@/lib/util/site"
import { HttpTypes } from "@medusajs/types"
import { Metadata } from "next"
import dynamicImport from "next/dynamic"
import { notFound } from "next/navigation"

const PCBuilderTemplate = dynamicImport(
  () => import("@/modules/pc-builder/templates/pc-builder-template"),
  {
    loading: () => (
      <div
        className="rounded-card border border-border-subtle bg-surface-page p-6 min-h-[640px] animate-pulse"
        aria-label="Loading Custom PC Builder"
      />
    ),
  }
)

export const dynamic = "force-dynamic"

export const metadata: Metadata = {
  title: "Custom PC Builder | CoreWave Commerce Australia",
  description:
    "Configure your custom desktop PC with live compatibility checking for CPU sockets, DDR4/DDR5 RAM, GPU chassis clearance, cooling, and PSU wattage headroom.",
}

function slimCalculatedPrice(cp: any) {
  if (!cp || typeof cp !== "object") return cp
  return {
    calculated_amount: cp.calculated_amount,
    original_amount: cp.original_amount,
    currency_code: cp.currency_code,
    is_calculated_price_tax_inclusive: cp.is_calculated_price_tax_inclusive,
    calculated_price: cp.calculated_price
      ? { price_list_type: cp.calculated_price.price_list_type }
      : undefined,
  }
}

function slimPCBuilderProduct(
  product: HttpTypes.StoreProduct
): HttpTypes.StoreProduct {
  return {
    id: product.id,
    title: product.title,
    handle: product.handle,
    thumbnail: product.thumbnail,
    collection_id: product.collection_id,
    categories: product.categories?.map((c) => ({
      id: c.id,
      name: c.name,
      handle: c.handle,
    })),
    metadata: product.metadata,
    options: product.options?.map((o) => ({ id: o.id, title: o.title })),
    variants: product.variants?.map((v) => ({
      id: v.id,
      title: v.title,
      sku: v.sku,
      inventory_quantity: v.inventory_quantity,
      manage_inventory: v.manage_inventory,
      allow_backorder: v.allow_backorder,
      metadata: v.metadata,
      options: v.options?.map((vo) => ({
        value: vo.value,
        option_id: vo.option_id,
        option: vo.option ? { title: vo.option.title } : undefined,
      })),
      calculated_price: slimCalculatedPrice(v.calculated_price),
    })),
  } as HttpTypes.StoreProduct
}

export default async function PCBuilderPage(props: {
  params: Promise<{ countryCode: string }>
  searchParams: Promise<{ build?: string }>
}) {
  const [{ countryCode }, searchParams] = await Promise.all([
    props.params,
    props.searchParams,
  ])

  const [region, regions, categories, origin] = await Promise.all([
    getRegion(countryCode).catch(() => null),
    listRegions().catch(() => [] as HttpTypes.StoreRegion[]),
    listCategories({
      limit: 100,
      fields: "id,name,handle,parent_category_id",
    }).catch(
      () => [] as HttpTypes.StoreProductCategory[]
    ),
    getSiteOrigin(),
  ])

  if (!region && regions.length > 0) {
    return notFound()
  }

  const categoryIdByHandle = new Map<string, string>()
  for (const cat of categories ?? []) {
    if (cat.handle) {
      categoryIdByHandle.set(cat.handle, cat.id)
    }
  }

  const allBuilderCategoryIds = Array.from(
    new Set(
      PC_BUILDER_STEPS.flatMap((step) =>
        step.categoryHandles
          .map((handle) => categoryIdByHandle.get(handle))
          .filter((id): id is string => Boolean(id))
      )
    )
  )

  let allSlotProducts: HttpTypes.StoreProduct[] = []
  if (allBuilderCategoryIds.length > 0) {
    try {
      const {
        response: { products },
      } = await listProducts({
        countryCode,
        queryParams: {
          category_id: allBuilderCategoryIds,
          limit: 100,
        },
      })
      allSlotProducts = (products ?? []).map(slimPCBuilderProduct)
    } catch {
      allSlotProducts = []
    }
  }

  const productsBySlot = Object.fromEntries(
    PC_BUILDER_STEPS.map((step) => {
      const handleSet = new Set(step.categoryHandles)
      const matching = allSlotProducts.filter((product) =>
        (product.categories ?? []).some(
          (cat) => cat.handle && handleSet.has(cat.handle)
        )
      )
      return [step.slot, matching]
    })
  ) as Record<PCBuilderSelectableSlot, HttpTypes.StoreProduct[]>

  const initialBuildParam =
    typeof searchParams.build === "string" ? searchParams.build : undefined

  const breadcrumbJsonLd = buildBreadcrumbStructuredData([
    { name: "Home", url: `${origin}/${countryCode}` },
    { name: "Custom PC Builder", url: `${origin}/${countryCode}/pc-builder` },
  ])

  return (
    <div className="bg-surface-subtle min-h-[75vh] py-6 small:py-10">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: toJsonLd(breadcrumbJsonLd) }}
      />
      <div className="content-container flex flex-col gap-6">
        {/* Server-rendered Page Intro Banner for instant FCP/LCP on mobile */}
        <div className="rounded-card border border-border-subtle bg-gradient-to-r from-corewave-navy via-corewave-graphite to-corewave-slate p-6 text-white shadow-card-rest">
          <div className="flex flex-col small:flex-row small:items-end justify-between gap-4">
            <div>
              <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-corewave-cyan font-semibold">
                CoreWave Custom PC Configurator
              </p>
              <h1 className="text-2xl small:text-3xl font-bold mt-1">
                Build Your Custom PC
              </h1>
              <p className="text-sm text-slate-300 mt-1.5 max-w-2xl">
                Select components step by step against live local CoreWave
                inventory. Real-time rules verify socket, RAM generation,
                chassis clearance, and 20% PSU wattage headroom.
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0 text-xs font-mono text-slate-300">
              <span className="h-2 w-2 rounded-full bg-corewave-cyan" />
              <span>
                AU Catalogue · {(region?.currency_code ?? "aud").toUpperCase()}
              </span>
            </div>
          </div>
        </div>

        <PCBuilderTemplate
          productsBySlot={productsBySlot}
          regionId={region?.id ?? ""}
          currencyCode={region?.currency_code ?? "aud"}
          initialBuildParam={initialBuildParam}
        />
      </div>
    </div>
  )
}
