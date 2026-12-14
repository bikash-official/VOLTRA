import { listProducts } from "@/lib/data/products"
import { getRegion } from "@/lib/data/regions"
import { mapStoreProductToCardProps } from "@/lib/util/product-card-mapper"
import { DEFAULT_COUNTRY_CODE } from "@/lib/util/site"
import { NextRequest, NextResponse } from "next/server"

// Serves Sydney-stocked top-catalogue hardware recommendations (extendable with CRM signals).
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const countryCode =
    searchParams.get("countryCode")?.toLowerCase() || DEFAULT_COUNTRY_CODE
  const limitParam = Number(searchParams.get("limit") || "5")
  const limit = Number.isFinite(limitParam)
    ? Math.min(Math.max(limitParam, 1), 12)
    : 5

  try {
    const region = await getRegion(countryCode).catch(() => null)
    if (!region) {
      return NextResponse.json({ products: [] }, { status: 200 })
    }

    const {
      response: { products },
    } = await listProducts({
      countryCode,
      queryParams: {
        limit,
      },
    })

    const cards = products.map((product) =>
      mapStoreProductToCardProps(product, region)
    )

    return NextResponse.json(
      { products: cards },
      {
        status: 200,
        headers: {
          "Cache-Control": "private, max-age=60",
        },
      }
    )
  } catch {
    return NextResponse.json({ products: [] }, { status: 200 })
  }
}
