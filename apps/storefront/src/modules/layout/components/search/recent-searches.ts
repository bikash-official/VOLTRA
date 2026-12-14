"use client"

import { migrateLegacyStorageKey } from "../../../../lib/util/storage-migration"
import { HttpTypes } from "@medusajs/types"
import { useCallback, useSyncExternalStore } from "react"

const STORAGE_KEY = "voltra:recent-searches:v1"
const MAX_RECENT = 6
const EMPTY_LIST: string[] = []

let cachedRaw: string | null = null
let cachedTerms: string[] = EMPTY_LIST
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

function getSnapshot(): string[] {
  if (typeof window === "undefined") {
    return EMPTY_LIST
  }

  try {
    const raw =
      migrateLegacyStorageKey(STORAGE_KEY, ":recent-searches:v1") ??
      window.localStorage.getItem(STORAGE_KEY)
    if (raw === cachedRaw) {
      return cachedTerms
    }
    cachedRaw = raw
    if (!raw) {
      cachedTerms = EMPTY_LIST
      return cachedTerms
    }
    const parsed = JSON.parse(raw)
    cachedTerms = Array.isArray(parsed)
      ? parsed.filter((item): item is string => typeof item === "string")
      : EMPTY_LIST
    return cachedTerms
  } catch {
    return EMPTY_LIST
  }
}

function getServerSnapshot(): string[] {
  return EMPTY_LIST
}

function writeTerms(terms: string[]) {
  if (typeof window === "undefined") return
  try {
    const serialized = JSON.stringify(terms)
    cachedRaw = serialized
    cachedTerms = terms
    window.localStorage.setItem(STORAGE_KEY, serialized)
    emitChange()
  } catch {
    // Ignore storage quota / private mode failures
  }
}

export function useRecentSearches() {
  const recentSearches = useSyncExternalStore(
    subscribe,
    getSnapshot,
    getServerSnapshot
  )

  const addRecentSearch = useCallback((term: string) => {
    const cleaned = term.trim()
    if (cleaned.length < 2) return
    const current = getSnapshot()
    const next = [
      cleaned,
      ...current.filter((t) => t.toLowerCase() !== cleaned.toLowerCase()),
    ].slice(0, MAX_RECENT)
    writeTerms(next)
  }, [])

  const clearRecentSearches = useCallback(() => {
    writeTerms([])
  }, [])

  return {
    recentSearches,
    addRecentSearch,
    clearRecentSearches,
  }
}

const KEYWORD_CATEGORY_HINTS: Array<{ keywords: string[]; handles: string[] }> =
  [
    {
      keywords: ["rtx", "radeon", "gpu", "graphics", "video", "vram", "4070", "4080", "4090", "apex", "titan"],
      handles: ["gpus"],
    },
    {
      keywords: ["cpu", "processor", "ryzen", "intel", "am5", "lga", "core", "nova", "coreline"],
      handles: ["cpus"],
    },
    {
      keywords: ["mobo", "motherboard", "b650", "z790", "x670", "atx", "socket"],
      handles: ["motherboards"],
    },
    {
      keywords: ["ram", "ddr4", "ddr5", "memory", "dimm", "cl30", "6000"],
      handles: ["ram"],
    },
    {
      keywords: ["ssd", "nvme", "m.2", "gen4", "storage", "velocity"],
      handles: ["ssds", "hdds"],
    },
    {
      keywords: ["hdd", "nas", "drive", "sata", "vault"],
      handles: ["hdds", "ssds"],
    },
    {
      keywords: ["monitor", "oled", "display", "screen", "175hz", "4k", "ultrawide"],
      handles: ["monitors"],
    },
    {
      keywords: ["case", "chassis", "tower", "sff", "matx", "airflow"],
      handles: ["cases"],
    },
    {
      keywords: ["cooler", "aio", "liquid", "fan", "thermal", "360mm", "air"],
      handles: ["cooling"],
    },
    {
      keywords: ["psu", "power", "watt", "850w", "1000w", "550w", "gold"],
      handles: ["power-supplies"],
    },
    {
      keywords: ["keyboard", "mouse", "headset", "peripheral"],
      handles: ["peripherals"],
    },
    {
      keywords: ["wifi", "router", "network", "switch", "ethernet"],
      handles: ["networking"],
    },
  ]

export function getSuggestedCategories(
  query: string,
  categories: HttpTypes.StoreProductCategory[]
): HttpTypes.StoreProductCategory[] {
  if (!categories.length) return []
  const cleaned = query.trim().toLowerCase()

  if (!cleaned) {
    return categories.filter((c) => !c.parent_category_id).slice(0, 6)
  }

  const scoredHandles = new Set<string>()
  for (const rule of KEYWORD_CATEGORY_HINTS) {
    if (rule.keywords.some((kw) => cleaned.includes(kw) || kw.includes(cleaned))) {
      for (const h of rule.handles) {
        scoredHandles.add(h)
      }
    }
  }

  const matched = categories.filter((cat) => {
    const handle = (cat.handle || "").toLowerCase()
    const name = (cat.name || "").toLowerCase()
    return (
      scoredHandles.has(handle) ||
      name.includes(cleaned) ||
      handle.includes(cleaned)
    )
  })

  if (matched.length > 0) {
    return matched.slice(0, 5)
  }

  return categories.filter((c) => !c.parent_category_id).slice(0, 4)
}
