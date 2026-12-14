import { listBrands } from "@/lib/data/brands"
import { getRegion, listRegions } from "@/lib/data/regions"
import { PageTransition } from "@/lib/motion"
import { getSiteOrigin } from "@/lib/util/site"
import BrandIndexGrid from "@/modules/brands/components/brand-index-grid"
import { HttpTypes } from "@medusajs/types"
import { Metadata } from "next"
import { notFound } from "next/navigation"

export const dynamic = "force-dynamic"

export async function generateMetadata(props: {
  params: Promise<{ countryCode: string }>
}): Promise<Metadata> {
  const { countryCode } = await props.params
  const origin = await getSiteOrigin()
  const title = "All Brands | CoreWave Commerce Australia"
  const description =
    "Shop by hardware brand at CoreWave Commerce Australia. Browse GPUs, CPUs, motherboards, memory, storage, cooling, cases, and networking by manufacturer."

  return {
    title: {
      absolute: title,
    },
    description,
    openGraph: {
      title,
      description,
      type: "website",
      url: `${origin}/${countryCode}/brands`,
    },
  }
}

export default async function BrandsIndexPage(props: {
  params: Promise<{ countryCode: string }>
}) {
  const { countryCode } = await props.params

  const [region, regions, brands] = await Promise.all([
    getRegion(countryCode).catch(() => null),
    listRegions().catch(() => [] as HttpTypes.StoreRegion[]),
    listBrands(countryCode).catch(() => []),
  ])

  if (!region && regions.length > 0) {
    return notFound()
  }

  return (
    <PageTransition className="bg-surface-subtle min-h-[75vh] py-6 small:py-10">
      <div className="content-container flex flex-col gap-6">
        <section className="rounded-card border border-border-subtle bg-gradient-to-r from-corewave-navy via-corewave-graphite to-corewave-slate p-6 small:p-8 text-white shadow-card-rest">
          <div className="flex flex-col small:flex-row small:items-end justify-between gap-4">
            <div className="max-w-2xl">
              <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-corewave-cyan font-semibold">
                CoreWave Brand Directory · A–Z
              </p>
              <h1 className="text-2xl small:text-3xl font-bold mt-1">
                Shop by Brand
              </h1>
              <p className="text-xs small:text-sm text-slate-300 mt-1.5">
                Explore our curated range of premium hardware brands stocked
                with local AUD Incl. 10% GST pricing.
              </p>
            </div>
            <div className="font-mono text-xs text-slate-300 shrink-0 tabular-nums">
              <span className="text-corewave-cyan font-semibold">
                {brands.length}
              </span>{" "}
              {brands.length === 1 ? "brand" : "brands"} indexed
            </div>
          </div>
        </section>

        <BrandIndexGrid brands={brands} />
      </div>
    </PageTransition>
  )
}
