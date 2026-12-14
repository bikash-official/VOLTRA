import assert from "node:assert/strict"
import test from "node:test"
import { HttpTypes } from "@medusajs/types"
import {
  aggregateBrandsFromProducts,
  filterProductsMatchingBrandHandle,
  groupBrandsByLetter,
  toBrandHandle,
} from "../util/brands"

function makeProduct(
  id: string,
  title: string,
  brand: string
): HttpTypes.StoreProduct {
  return {
    id,
    title,
    handle: id,
    metadata: { brand },
    categories: [],
    variants: [],
    options: [],
  } as unknown as HttpTypes.StoreProduct
}

test("toBrandHandle normalizes CoreWave brand names cleanly", () => {
  assert.equal(toBrandHandle("CoreWave Graphics (Test)"), "corewave-graphics-test")
  assert.equal(toBrandHandle("  ASUS ROG  "), "asus-rog")
})

test("aggregateBrandsFromProducts and groupBrandsByLetter compute accurate counts and A-Z groups", () => {
  const products = [
    makeProduct("p1", "Apex GPU", "CoreWave Graphics (Test)"),
    makeProduct("p2", "Pulse GPU", "CoreWave Graphics (Test)"),
    makeProduct("p3", "Nova CPU", "CoreWave Silicon (Test)"),
    makeProduct("p4", "Monitor", "Aurora Displays"),
  ]

  const brands = aggregateBrandsFromProducts(products)
  assert.equal(brands.length, 3)
  assert.equal(brands[0].name, "Aurora Displays")
  assert.equal(brands[1].name, "CoreWave Graphics (Test)")
  assert.equal(brands[1].productCount, 2)

  const grouped = groupBrandsByLetter(brands)
  assert.deepEqual(
    grouped.map((g) => g.letter),
    ["A", "C"]
  )
  assert.equal(grouped[0].brands.length, 1)
  assert.equal(grouped[1].brands.length, 2)

  const matched = filterProductsMatchingBrandHandle(
    products,
    "corewave-graphics-test"
  )
  assert.equal(matched.length, 2)
})
