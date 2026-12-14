import assert from "node:assert/strict"
import {
  clearServerTtlCache,
  getOrSetServerTtlCache,
} from "../util/server-ttl-cache"

async function run() {
  clearServerTtlCache()

  let callCount = 0
  const loader = async () => {
    callCount++
    return { categories: ["cpus", "gpus"], fetchedAt: callCount }
  }

  // First call fetches; second call hits cache
  const first = await getOrSetServerTtlCache("categories:test", loader, 60_000)
  const second = await getOrSetServerTtlCache("categories:test", loader, 60_000)
  assert.equal(callCount, 1)
  assert.deepEqual(first, second)

  // Concurrent calls coalesce into one inflight request
  clearServerTtlCache("categories:")
  let concurrentCalls = 0
  const slowLoader = async () => {
    concurrentCalls++
    await new Promise((r) => setTimeout(r, 25))
    return ["brands:amd", "brands:nvidia"]
  }
  const [a, b] = await Promise.all([
    getOrSetServerTtlCache("brands:test", slowLoader, 60_000),
    getOrSetServerTtlCache("brands:test", slowLoader, 60_000),
  ])
  assert.equal(concurrentCalls, 1)
  assert.deepEqual(a, b)

  // Expired entry revalidates and falls back to stale data on upstream error
  await getOrSetServerTtlCache("stale:test", async () => "cached-v1", 1)
  await new Promise((r) => setTimeout(r, 10))
  const staleFallback = await getOrSetServerTtlCache(
    "stale:test",
    async () => {
      throw new Error("backend timeout")
    },
    60_000
  )
  assert.equal(staleFallback, "cached-v1")

  console.log("✔ server-ttl-cache handles hit, inflight dedup, and stale fallback cleanly")
}

run().catch((err) => {
  console.error(err)
  process.exit(1)
})
