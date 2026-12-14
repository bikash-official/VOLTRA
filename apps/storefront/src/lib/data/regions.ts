"use server"

import { sdk } from "@/lib/config"
import medusaError from "@/lib/util/medusa-error"
import { getOrSetServerTtlCache } from "@/lib/util/server-ttl-cache"
import { HttpTypes } from "@medusajs/types"
import { getCacheOptions } from "./cookies"

const ONE_HOUR_MS = 60 * 60 * 1000

export const listRegions = async (): Promise<HttpTypes.StoreRegion[]> => {
  return getOrSetServerTtlCache(
    "regions:list",
    async () =>
      sdk.client
        .fetch<{ regions: HttpTypes.StoreRegion[] }>(`/store/regions`, {
          method: "GET",
          next: { revalidate: 3600 },
        })
        .then(({ regions }: { regions: HttpTypes.StoreRegion[] }) => regions)
        .catch(medusaError),
    ONE_HOUR_MS
  )
}

export const retrieveRegion = async (
  id: string
): Promise<HttpTypes.StoreRegion> => {
  const next = {
    ...(await getCacheOptions(["regions", id].join("-"))),
  }

  return sdk.client
    .fetch<{ region: HttpTypes.StoreRegion }>(`/store/regions/${id}`, {
      method: "GET",
      next,
    })
    .then(({ region }: { region: HttpTypes.StoreRegion }) => region)
    .catch(medusaError)
}

const regionMap = new Map<string, HttpTypes.StoreRegion>()

export const getRegion = async (
  countryCode: string
): Promise<HttpTypes.StoreRegion | null> => {
  try {
    const normalizedCode = countryCode?.toLowerCase()
    if (normalizedCode && regionMap.has(normalizedCode)) {
      return regionMap.get(normalizedCode) ?? null
    }

    const regions = await listRegions()

    if (!regions) {
      return null
    }

    regions.forEach((region) => {
      region.countries?.forEach((c) => {
        if (c?.iso_2) {
          regionMap.set(c.iso_2.toLowerCase(), region)
        }
      })
    })

    const defaultCode = (
      process.env.NEXT_PUBLIC_DEFAULT_REGION || "au"
    ).toLowerCase()
    const region = normalizedCode
      ? regionMap.get(normalizedCode)
      : regionMap.get(defaultCode)

    return region ?? null
  } catch (e: any) {
    return null
  }
}
