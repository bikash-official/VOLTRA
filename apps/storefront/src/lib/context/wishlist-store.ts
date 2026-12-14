"use client"

import { migrateLegacyStorageKey } from "@/lib/util/storage-migration"
import {
  mergeWishlistIds,
  sanitizeWishlistIds,
  toggleWishlistId,
} from "@/lib/util/wishlist-sync"
import { useCallback, useSyncExternalStore } from "react"

const STORAGE_KEY = "voltra:wishlist:v1"
const EMPTY_LIST: string[] = []

let cachedRaw: string | null = null
let cachedLocalIds: string[] = EMPTY_LIST

let activeCustomerId: string | null = null
let serverWishlistIds: string[] = EMPTY_LIST
let wishlistSyncError: string | null = null
const listeners = new Set<() => void>()

function emitChange() {
  for (const listener of listeners) {
    listener()
  }
}

function subscribe(listener: () => void) {
  listeners.add(listener)

  const onStorage = (event: StorageEvent) => {
    if (event.key === STORAGE_KEY) {
      emitChange()
    }
  }

  if (typeof window !== "undefined") {
    window.addEventListener("storage", onStorage)
  }

  return () => {
    listeners.delete(listener)
    if (typeof window !== "undefined") {
      window.removeEventListener("storage", onStorage)
    }
  }
}

function readLocalIds(): string[] {
  if (typeof window === "undefined") {
    return EMPTY_LIST
  }

  try {
    const raw =
      migrateLegacyStorageKey(STORAGE_KEY, ":wishlist:v1") ??
      window.localStorage.getItem(STORAGE_KEY)
    if (raw === cachedRaw) {
      return cachedLocalIds
    }
    cachedRaw = raw
    if (!raw) {
      cachedLocalIds = EMPTY_LIST
      return cachedLocalIds
    }
    const parsed = JSON.parse(raw)
    cachedLocalIds = sanitizeWishlistIds(parsed)
    return cachedLocalIds
  } catch {
    return EMPTY_LIST
  }
}

function writeLocalIds(ids: string[]) {
  if (typeof window === "undefined") return
  try {
    if (ids.length === 0) {
      cachedRaw = null
      cachedLocalIds = EMPTY_LIST
      window.localStorage.removeItem(STORAGE_KEY)
    } else {
      const serialized = JSON.stringify(ids)
      cachedRaw = serialized
      cachedLocalIds = ids
      window.localStorage.setItem(STORAGE_KEY, serialized)
    }
    emitChange()
  } catch {
    // Ignore storage quota failures gracefully
  }
}

function getSnapshot(): string[] {
  if (activeCustomerId !== null) {
    return serverWishlistIds
  }
  return readLocalIds()
}

function getServerSnapshot(): string[] {
  return EMPTY_LIST
}

export async function syncWishlistForCustomer(
  customerId: string | null
): Promise<void> {
  if (!customerId) {
    if (activeCustomerId !== null) {
      activeCustomerId = null
      serverWishlistIds = EMPTY_LIST
      wishlistSyncError = null
      emitChange()
    }
    return
  }

  const localPending = readLocalIds()
  activeCustomerId = customerId

  try {
    const res =
      localPending.length > 0
        ? await fetch("/api/storefront/wishlist", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ merge_product_ids: localPending }),
          })
        : await fetch("/api/storefront/wishlist", {
            method: "GET",
            cache: "no-store",
          })

    if (!res.ok) {
      if (res.status === 401) {
        activeCustomerId = null
        emitChange()
      }
      return
    }

    const data = (await res.json().catch(() => null)) as {
      product_ids?: unknown
    } | null
    const synced = sanitizeWishlistIds(data?.product_ids)
    serverWishlistIds = synced
    wishlistSyncError = null

    if (localPending.length > 0) {
      // Anonymous local items are now persisted on the customer account
      writeLocalIds([])
    } else {
      emitChange()
    }
  } catch {
    // Preserve optimistic local items merged cleanly if network momentarily fails
    serverWishlistIds = mergeWishlistIds(serverWishlistIds, localPending)
    emitChange()
  }
}

export function useWishlist() {
  const wishlistIds = useSyncExternalStore(
    subscribe,
    getSnapshot,
    getServerSnapshot
  )

  const toggleWishlist = useCallback((productId: string) => {
    if (activeCustomerId !== null) {
      const previous = serverWishlistIds
      const { nextIds, action } = toggleWishlistId(previous, productId)
      serverWishlistIds = nextIds
      wishlistSyncError = null
      emitChange()

      const request =
        action === "add"
          ? fetch("/api/storefront/wishlist", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ product_id: productId }),
            })
          : fetch(
              `/api/storefront/wishlist?product_id=${encodeURIComponent(
                productId
              )}`,
              { method: "DELETE" }
            )

      request
        .then(async (res) => {
          if (!res.ok) {
            throw new Error("Wishlist sync failed")
          }
          const json = (await res.json().catch(() => null)) as {
            product_ids?: unknown
          } | null
          if (json && Array.isArray(json.product_ids)) {
            serverWishlistIds = sanitizeWishlistIds(json.product_ids)
            emitChange()
          }
        })
        .catch(() => {
          // Reconcile back to server state if request failed
          serverWishlistIds = previous
          wishlistSyncError =
            "Could not update your synced wishlist. Changes reverted."
          emitChange()
        })
      return
    }

    const current = readLocalIds()
    const { nextIds } = toggleWishlistId(current, productId)
    writeLocalIds(nextIds)
  }, [])

  const isWishlisted = useCallback(
    (productId: string) => wishlistIds.includes(productId),
    [wishlistIds]
  )

  return {
    wishlistIds,
    isWishlisted,
    toggleWishlist,
    isSynced: activeCustomerId !== null,
    syncError: wishlistSyncError,
  }
}
