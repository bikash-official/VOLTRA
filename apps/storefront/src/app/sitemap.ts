import { sdk } from "@/lib/config"
import {
  listPublishedCmsPages,
  listStoreModuleBrands,
} from "@/lib/data/phase-10-4e"
import { listRegions } from "@/lib/data/regions"
import { toBrandHandle } from "@/lib/util/brands"
import { COREWAVE_COLLECTION_CAMPAIGNS } from "@/lib/util/collections"
import { getSiteOrigin, listCountryCodes } from "@/lib/util/site"
import type { MetadataRoute } from "next"

const STATIC_PATHS = [
  "",
  "/store",
  "/deals",
  "/brands",
  "/pc-builder",
  "/business",
  "/careers",
  "/faq",
  "/blog",
  "/guides",
  "/compare",
  "/wishlist",
  "/about",
  "/warranty",
  "/shipping",
  "/returns",
  "/terms",
  "/privacy",
  "/contact",
]
const PAGE_SIZE = 200

type Page<T> = { items: T[]; count: number }

async function listAll<T>(fetchPage: (offset: number) => Promise<Page<T>>) {
  const all: T[] = []
  for (let offset = 0; ; offset += PAGE_SIZE) {
    const { items, count } = await fetchPage(offset)
    all.push(...items)
    if (offset + PAGE_SIZE >= count || !items.length) {
      return all
    }
  }
}

type Entry = {
  handle?: string | null
  updated_at?: string | Date | null
  metadata?: Record<string, unknown> | null
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const query = { fields: "handle,updated_at", limit: PAGE_SIZE }

  const [
    origin,
    regions,
    products,
    categories,
    collections,
    moduleBrands,
    blogPosts,
    buyingGuides,
  ] = await Promise.all([
    getSiteOrigin(),
    listRegions().catch(() => []),
    listAll<Entry>((offset) =>
      sdk.store.product
        .list({ fields: "handle,updated_at,+metadata", limit: PAGE_SIZE, offset })
        .then((res) => ({ items: res.products, count: res.count }))
    ).catch(() => []),
    listAll<Entry>((offset) =>
      sdk.store.category
        .list({ ...query, offset })
        .then((res) => ({ items: res.product_categories, count: res.count }))
    ).catch(() => []),
    listAll<Entry>((offset) =>
      sdk.store.collection
        .list({ ...query, offset })
        .then((res) => ({ items: res.collections, count: res.count }))
    ).catch(() => []),
    listStoreModuleBrands().catch(() => []),
    listPublishedCmsPages("blog").catch(() => []),
    listPublishedCmsPages("guide").catch(() => []),
  ])

  const mergedCollections: Entry[] = [...collections]
  const seenCollectionHandles = new Set(
    collections.map((c) => c.handle).filter(Boolean)
  )
  for (const handle of Object.keys(COREWAVE_COLLECTION_CAMPAIGNS)) {
    if (!seenCollectionHandles.has(handle)) {
      mergedCollections.push({ handle })
    }
  }

  const brandHandles = Array.from(
    new Set([
      ...moduleBrands.map((b) => b.handle),
      ...products
        .map((p) => {
          const b = p.metadata?.brand
          return typeof b === "string" && b.trim() ? toBrandHandle(b) : ""
        })
        .filter(Boolean),
    ])
  ).sort()

  const toEntries = (base: string, prefix: string, items: Entry[]) =>
    items
      .filter((item) => item.handle)
      .map((item) => ({
        url: `${base}/${prefix}/${item.handle}`,
        lastModified: item.updated_at ? new Date(item.updated_at) : undefined,
      }))

  return listCountryCodes(regions).flatMap((countryCode) => {
    const base = `${origin}/${countryCode}`
    return [
      ...STATIC_PATHS.map((path) => ({ url: `${base}${path}` })),
      ...toEntries(base, "products", products),
      ...toEntries(base, "categories", categories),
      ...toEntries(base, "collections", mergedCollections),
      ...brandHandles.map((handle) => ({ url: `${base}/brands/${handle}` })),
      ...blogPosts.map((post) => ({
        url: `${base}/blog/${post.slug}`,
        lastModified: post.published_at ? new Date(post.published_at) : undefined,
      })),
      ...buyingGuides.map((guide) => ({
        url: `${base}/guides/${guide.slug}`,
        lastModified: guide.published_at
          ? new Date(guide.published_at)
          : undefined,
      })),
    ]
  })
}
