import { HttpTypes } from "@medusajs/types"
import { NextRequest, NextResponse } from "next/server"

const BACKEND_URL =
  process.env.MEDUSA_BACKEND_URL || process.env.NEXT_PUBLIC_MEDUSA_BACKEND_URL
const PUBLISHABLE_API_KEY = process.env.NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY
const DEFAULT_REGION = (
  process.env.NEXT_PUBLIC_DEFAULT_REGION || "au"
).toLowerCase()
const IS_HTTPS_ORIGIN = (process.env.NEXT_PUBLIC_BASE_URL || "").startsWith(
  "https://"
)

const regionMapCache = {
  regionMap: new Map<string, HttpTypes.StoreRegion>(),
  regionMapUpdated: 0,
}

async function getRegionMap(cacheId: string) {
  const { regionMap, regionMapUpdated } = regionMapCache

  if (
    !regionMap.keys().next().value ||
    regionMapUpdated < Date.now() - 3600 * 1000
  ) {
    let regions: HttpTypes.StoreRegion[] | undefined

    try {
      // Fetch regions from VOLTRA backend. Edge middleware uses native fetch instead of the Node JS SDK.
      ;({ regions } = await fetch(`${BACKEND_URL}/store/regions`, {
        headers: {
          "x-publishable-api-key": PUBLISHABLE_API_KEY!,
        },
        next: {
          revalidate: 3600,
          tags: [`regions-${cacheId}`],
        },
      }).then(async (response) => {
        const json = await response.json()

        if (!response.ok) {
          throw new Error(json.message)
        }

        return json
      }))
    } catch (error) {
      // Keep using the regions we have until the backend is back, so an outage doesn't break every page
      if (regionMap.size) {
        return regionMap
      }

      throw error
    }

    if (!regions?.length) {
      throw new Error(
        "No regions found. Please configure regions in VOLTRA Operations Admin."
      )
    }

    // Create a map of country codes to regions.
    const newRegionMap = new Map<string, HttpTypes.StoreRegion>()
    regions.forEach((region: HttpTypes.StoreRegion) => {
      region.countries?.forEach((c) => {
        newRegionMap.set(c.iso_2 ?? "", region)
      })
    })

    regionMapCache.regionMap = newRegionMap
    regionMapCache.regionMapUpdated = Date.now()
  }

  return regionMapCache.regionMap
}

/**
 * Resolves the country code from the URL, falling back to the store default.
 * Not IP-based, so crawlers and AI agents get a stable redirect.
 */
async function getCountryCode(
  request: NextRequest,
  regionMap: Map<string, HttpTypes.StoreRegion | number>
) {
  try {
    let countryCode

    const urlCountryCode = request.nextUrl.pathname.split("/")[1]?.toLowerCase()

    // Never allow /app (Medusa backend admin path) to resolve as a storefront country
    if (
      urlCountryCode &&
      urlCountryCode !== "app" &&
      regionMap.has(urlCountryCode)
    ) {
      countryCode = urlCountryCode
    } else if (regionMap.has(DEFAULT_REGION)) {
      countryCode = DEFAULT_REGION
    } else if (regionMap.keys().next().value) {
      countryCode = regionMap.keys().next().value
    }

    return countryCode || DEFAULT_REGION
  } catch (error) {
    if (process.env.NODE_ENV === "development") {
      console.error(
        "Middleware.ts: Error resolving country code. Ensure regions are seeded in VOLTRA Operations Admin and backend URL env vars are set."
      )
    }
    return DEFAULT_REGION
  }
}

async function setCacheId(request: NextRequest, response: NextResponse) {
  const cacheId = request.nextUrl.searchParams.get("_medusa_cache_id")

  if (cacheId) {
    return cacheId
  }

  const newCacheId = crypto.randomUUID()
  response.cookies.set("_medusa_cache_id", newCacheId, {
    maxAge: 60 * 60 * 24,
    sameSite: "lax",
    secure: IS_HTTPS_ORIGIN,
  })
  return newCacheId
}

const PROXY_BACKEND_ORIGIN = (
  process.env.MEDUSA_BACKEND_URL ||
  process.env.NEXT_PUBLIC_MEDUSA_BACKEND_URL ||
  "https://d24snzp7x5wine.cloudfront.net"
).replace(/\/$/, "")

function isUnifiedBackendProxyPath(pathname: string): boolean {
  if (pathname === "/app" || pathname.startsWith("/app/")) return true
  if (pathname.startsWith("/auth/")) return true
  if (pathname.startsWith("/store/")) return true
  if (
    pathname.startsWith("/admin/") &&
    pathname !== "/admin/assembly" &&
    !pathname.startsWith("/admin/assembly/")
  ) {
    return true
  }
  return false
}

/**
 * Middleware to handle unified admin/API runtime proxying, region selection, and cache id.
 */
export async function middleware(request: NextRequest) {
  const { pathname, search } = request.nextUrl

  if (isUnifiedBackendProxyPath(pathname)) {
    return NextResponse.rewrite(
      new URL(`${pathname}${search}`, PROXY_BACKEND_ORIGIN)
    )
  }

  const searchParams = request.nextUrl.searchParams
  const cartId = searchParams.get("cart_id")
  const checkoutStep = searchParams.get("step")
  const cacheIdCookie = request.cookies.get("_medusa_cache_id")
  const cartIdCookie = request.cookies.get("_medusa_cart_id")

  let redirectUrl = request.nextUrl.href

  let response = NextResponse.redirect(redirectUrl, 307)

  // Set a cache id to invalidate the cache for this instance only
  const cacheId = await setCacheId(request, response)

  const regionMap = await getRegionMap(cacheId).catch(() => null)

  const resolvedCountry = regionMap
    ? await getCountryCode(request, regionMap)
    : DEFAULT_REGION
  const countryCode =
    resolvedCountry && resolvedCountry !== "app" ? resolvedCountry : DEFAULT_REGION

  const urlHasCountryCode =
    countryCode &&
    request.nextUrl.pathname.split("/")[1]?.toLowerCase() === countryCode

  const isRoot = request.nextUrl.pathname === "/"

  // Always redirect "/" cleanly to "/au" (or active default region), never "/app"
  if (isRoot && !cartId) {
    const rootRedirect = NextResponse.redirect(
      new URL(`/${countryCode}${request.nextUrl.search || ""}`, request.url),
      307
    )
    if (!cacheIdCookie) {
      rootRedirect.cookies.set("_medusa_cache_id", cacheId, {
        maxAge: 60 * 60 * 24,
        sameSite: "lax",
        secure: IS_HTTPS_ORIGIN,
      })
    }
    return rootRedirect
  }

  // Pass through localized country routes without redundant redirect
  if (urlHasCountryCode && (!cartId || cartIdCookie)) {
    const pageResponse = NextResponse.next()
    if (!cacheIdCookie) {
      pageResponse.cookies.set("_medusa_cache_id", cacheId, {
        maxAge: 60 * 60 * 24,
        sameSite: "lax",
        secure: IS_HTTPS_ORIGIN,
      })
    }
    return pageResponse
  }

  // check if the url is a static asset: a file name only, like /robots.txt.
  // A "." in an earlier segment, like /old-page.html/store, is a page.
  if (/\.[a-z0-9]+$/i.test(request.nextUrl.pathname)) {
    return NextResponse.next()
  }

  const redirectPath =
    request.nextUrl.pathname === "/" ? "" : request.nextUrl.pathname

  const queryString = request.nextUrl.search ? request.nextUrl.search : ""

  // If no country code is set, we redirect to the relevant region.
  if (!urlHasCountryCode && countryCode) {
    redirectUrl = `${request.nextUrl.origin}/${countryCode}${redirectPath}${queryString}`
    response = NextResponse.redirect(`${redirectUrl}`, 307)
  }

  // If a cart_id is in the params, we set it as a cookie and redirect to the address step.
  if (cartId && !checkoutStep) {
    redirectUrl = `${redirectUrl}&step=address`
    response = NextResponse.redirect(`${redirectUrl}`, 307)
    response.cookies.set("_medusa_cart_id", cartId, {
      maxAge: 60 * 60 * 24,
      httpOnly: true,
      sameSite: "lax",
      secure: IS_HTTPS_ORIGIN,
    })
  }

  return response
}

export const config = {
  matcher: [
    "/((?!api/|admin/assembly(?:/|$)|ucp/|buy/|\\.well-known/|_next/static|_next/image|favicon.ico|images/|assets/|.*\\.(?:png|svg|jpg|jpeg|gif|webp)$).*)",
  ],
}
