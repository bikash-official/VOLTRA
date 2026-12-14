import assert from "node:assert/strict"
import test from "node:test"
import {
  buildPlpFacets,
  filterProductsByPlpState,
  parsePlpSearchParams,
} from "../util/plp-filters"

const mockProducts: any[] = [
  {
    id: "prod_gpu",
    title: "Apex GPU 16GB",
    metadata: { brand: "CoreWave Graphics (Test)" },
    options: [{ title: "Finish", values: [{ value: "Graphite" }] }],
    variants: [
      {
        calculated_price: { calculated_amount: 1299 },
        manage_inventory: true,
        inventory_quantity: 14,
      },
    ],
  },
  {
    id: "prod_hdd",
    title: "VaultNAS 12TB HDD",
    metadata: { brand: "CoreWave Storage (Test)" },
    options: [{ title: "Capacity", values: [{ value: "12TB" }] }],
    variants: [
      {
        calculated_price: { calculated_amount: 349 },
        manage_inventory: true,
        allow_backorder: true,
        inventory_quantity: 0,
      },
    ],
  },
]

test("parsePlpSearchParams parses sort, multi-value brand, price, stock, and spec params", () => {
  const parsed = parsePlpSearchParams({
    sort: "price_asc",
    brand: ["CoreWave Graphics (Test)", "CoreWave Storage (Test)"],
    minPrice: "200",
    maxPrice: "1500",
    stock: "in_stock",
    spec: "Finish:Graphite",
    page: "2",
  })

  assert.equal(parsed.sort, "price_asc")
  assert.deepEqual(parsed.brands, [
    "CoreWave Graphics (Test)",
    "CoreWave Storage (Test)",
  ])
  assert.equal(parsed.minPrice, 200)
  assert.equal(parsed.maxPrice, 1500)
  assert.deepEqual(parsed.stock, ["in_stock"])
  assert.deepEqual(parsed.specs, ["Finish:Graphite"])
  assert.equal(parsed.page, 2)
})

test("buildPlpFacets and filterProductsByPlpState compute accurate real counts and filtered subsets", () => {
  const facets = buildPlpFacets(mockProducts)
  assert.equal(facets.brands.length, 2)
  assert.equal(facets.stockCounts.in_stock, 1)
  assert.equal(facets.stockCounts.supplier, 1)
  assert.equal(facets.minAvailablePrice, 349)
  assert.equal(facets.maxAvailablePrice, 1299)

  const filters = parsePlpSearchParams({
    brand: "CoreWave Graphics (Test)",
    minPrice: "1000",
    stock: "in_stock",
  })
  const filtered = filterProductsByPlpState(mockProducts, filters)
  assert.equal(filtered.length, 1)
  assert.equal(filtered[0].id, "prod_gpu")
})
