import { getProductsById, listProducts } from "@/lib/data/products"
import { getRegion } from "@/lib/data/regions"
import { mapStoreProductToCardProps } from "@/lib/util/product-card-mapper"
import { NextRequest, NextResponse } from "next/server"

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const countryCode = searchParams.get("countryCode") || "au"
  const rawIds = searchParams.get("ids") || ""
  const ids = rawIds
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, 24)

  const limitParam = Number(searchParams.get("limit") || "12")
  const limit = Number.isFinite(limitParam)
    ? Math.min(Math.max(limitParam, 1), 24)
    : 12

  try {
    const region = await getRegion(countryCode).catch(() => null)
    if (!region) {
      return NextResponse.json({ products: [] }, { status: 200 })
    }

    if (rawIds.trim().length > 0) {
      if (ids.length === 0) {
        return NextResponse.json({ products: [] }, { status: 200 })
      }
      const fetched = await getProductsById({
        ids,
        regionId: region.id,
      }).catch(() => [])

      return NextResponse.json(
        {
          products: fetched.map((p) => mapStoreProductToCardProps(p, region)),
        },
        { status: 200 }
      )
    }

    const { response } = await listProducts({
      countryCode,
      queryParams: {
        limit,
      },
    })

    return NextResponse.json(
      {
        products: (response.products ?? []).map((p) =>
          mapStoreProductToCardProps(p, region)
        ),
      },
      { status: 200 }
    )
  } catch {
    return NextResponse.json({ products: [] }, { status: 200 })
  }
}
