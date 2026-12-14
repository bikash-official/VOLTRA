import { listCategories } from "@/lib/data/categories"
import { getCollectionByHandle, listCollections } from "@/lib/data/collections"
import {
  listStoreActiveCoupons,
  listStorePublishedPrebuilts,
} from "@/lib/data/phase-10-4e"
import { listRegions } from "@/lib/data/regions"
import {
  COREWAVE_COLLECTION_CAMPAIGNS,
  getCollectionCampaignMeta,
} from "@/lib/util/collections"
import {
  parsePlpSearchParams,
  type PlpSearchParamsInput,
} from "@/lib/util/plp-filters"
import { getSiteOrigin } from "@/lib/util/site"
import CollectionTemplate from "@/modules/collections/templates"
import { HttpTypes, StoreCollection, StoreRegion } from "@medusajs/types"
import { Metadata } from "next"
import { notFound } from "next/navigation"

export const dynamic = "force-dynamic"
export const dynamicParams = true

type Props = {
  params: Promise<{ handle: string; countryCode: string }>
  searchParams: Promise<PlpSearchParamsInput>
}

export const PRODUCT_LIMIT = 12

export async function generateStaticParams() {
  try {
    const { collections } = await listCollections({
      offset: "0",
      limit: "100",
    })

    if (!collections) {
      return []
    }

    const countryCodes = await listRegions().then(
      (regions: StoreRegion[]) =>
        regions
          ?.map((r) => r.countries?.map((c) => c.iso_2))
          .flat()
          .filter(Boolean) as string[]
    )

    const collectionHandles = collections.map(
      (collection: StoreCollection) => collection.handle
    )

    return (
      countryCodes
        ?.map((countryCode: string) =>
          collectionHandles.map((handle: string | undefined) => ({
            countryCode,
            handle,
          }))
        )
        .flat() ?? []
    )
  } catch {
    return []
  }
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const params = await props.params
  const [collection, origin] = await Promise.all([
    getCollectionByHandle(params.handle),
    getSiteOrigin(),
  ])

  const knownMeta = COREWAVE_COLLECTION_CAMPAIGNS[params.handle]
  if (!collection && !knownMeta) {
    notFound()
  }

  const campaign = getCollectionCampaignMeta(
    params.handle,
    collection?.title ?? knownMeta?.title
  )

  return {
    title: campaign.metaTitle,
    description: campaign.metaDescription,
    openGraph: {
      title: campaign.metaTitle,
      description: campaign.metaDescription,
      type: "website",
      url: `${origin}/${params.countryCode}/collections/${params.handle}`,
    },
  }
}

export default async function CollectionPage(props: Props) {
  const searchParams = await props.searchParams
  const params = await props.params
  const filterState = parsePlpSearchParams(searchParams)

  const [collection, categories, activeCoupons, prebuilts] = await Promise.all([
    getCollectionByHandle(params.handle),
    listCategories().catch(() => []),
    listStoreActiveCoupons(params.handle).catch(() => []),
    params.handle === "gaming-pcs"
      ? listStorePublishedPrebuilts("gaming").catch(() => [])
      : Promise.resolve([]),
  ])

  const knownMeta = COREWAVE_COLLECTION_CAMPAIGNS[params.handle]
  if (!collection && !knownMeta) {
    notFound()
  }

  const resolvedCollection: HttpTypes.StoreCollection = collection ?? {
    id: "",
    handle: params.handle,
    title: knownMeta!.title,
    created_at: "",
    updated_at: "",
    deleted_at: null,
    metadata: {},
  }

  return (
    <CollectionTemplate
      collection={resolvedCollection}
      categories={categories}
      filterState={filterState}
      countryCode={params.countryCode}
      activeCoupons={activeCoupons}
      prebuilts={prebuilts}
    />
  )
}
