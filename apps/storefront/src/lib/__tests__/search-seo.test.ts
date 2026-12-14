import assert from "node:assert/strict"
import test from "node:test"
import { buildProductSeoCopy, truncateSeoDescription } from "../util/seo"
import { getSuggestedCategories } from "../../modules/layout/components/search/recent-searches"

const mockCategories: any[] = [
  { id: "cat_1", name: "CPUs", handle: "cpus", parent_category_id: null },
  { id: "cat_2", name: "GPUs", handle: "gpus", parent_category_id: null },
  { id: "cat_3", name: "RAM", handle: "ram", parent_category_id: null },
  { id: "cat_4", name: "Monitors", handle: "monitors", parent_category_id: null },
]

test("getSuggestedCategories matches hardware keyword hints to real categories", () => {
  const rtxMatches = getSuggestedCategories("rtx", mockCategories)
  assert.ok(rtxMatches.some((c) => c.handle === "gpus"))

  const cpuMatches = getSuggestedCategories("am5", mockCategories)
  assert.ok(cpuMatches.some((c) => c.handle === "cpus"))

  const idleMatches = getSuggestedCategories("", mockCategories)
  assert.equal(idleMatches.length, 4)
})

test("truncateSeoDescription and buildProductSeoCopy enforce <= 158 chars with brand", () => {
  const longText =
    "High performance 8-core desktop processor engineered with PCIe Gen5 lanes, DDR5 controller support, low latency L3 cache, and thermal efficiency for workstations and custom gaming rigs in Australia."
  const truncated = truncateSeoDescription(longText, 158)
  assert.ok(truncated.length <= 158)
  assert.ok(truncated.endsWith("…"))

  const seo = buildProductSeoCopy({
    title: "Nova X8 AM5 Processor",
    brand: "CoreWave Silicon (Test)",
    description: longText,
    storeName: "CoreWave Commerce",
  })
  assert.equal(
    seo.title,
    "Nova X8 AM5 Processor — CoreWave Silicon (Test) | CoreWave Commerce"
  )
  assert.ok(seo.description.length <= 158)
  assert.ok(seo.description.includes("CoreWave Silicon (Test)"))
})
