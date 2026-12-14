"use client"

import { useOptionalCart } from "@/lib/context/cart-context"
import { markCartAsCustomPcBuild } from "@/lib/data/cart"
import { addToCartEventBus } from "@/lib/data/cart-event-bus"
import {
  BuildComponentSelection,
  calculateEstimatedWattage,
  calculateTotalBuildPrice,
  evaluateBuildCompatibility,
  parseBuildParam,
  PC_BUILDER_STEPS,
  PCBuildComponents,
  PCBuilderSelectableSlot,
  PCBuilderSlot,
  PCBuildState,
  serializeBuildToParam,
  SerializedBuildItem,
} from "@/lib/pc-builder/compatibility-engine"
import { migrateLegacyStorageKey } from "@/lib/util/storage-migration"
import { HttpTypes } from "@medusajs/types"
import { toast } from "@medusajs/ui"
import { useParams } from "next/navigation"
import React, {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  useSyncExternalStore,
} from "react"

const STORAGE_KEY = "voltra:pc-builder:v1"
type StoredBuildMap = Partial<Record<PCBuilderSlot, { handle: string; variantId?: string }>>

const EMPTY_STORED_MAP: StoredBuildMap = {}
let cachedRawStorage: string | null = null
let cachedStoredMap: StoredBuildMap = EMPTY_STORED_MAP
const storageListeners = new Set<() => void>()

function emitStorageChange() {
  for (const listener of storageListeners) {
    listener()
  }
}

function subscribeStorage(listener: () => void) {
  storageListeners.add(listener)

  const onStorage = (event: StorageEvent) => {
    if (event.key === STORAGE_KEY) {
      emitStorageChange()
    }
  }

  if (typeof window !== "undefined") {
    window.addEventListener("storage", onStorage)
  }

  return () => {
    storageListeners.delete(listener)
    if (typeof window !== "undefined") {
      window.removeEventListener("storage", onStorage)
    }
  }
}

function readStoredMap(): StoredBuildMap {
  if (typeof window === "undefined") {
    return EMPTY_STORED_MAP
  }

  try {
    const raw =
      migrateLegacyStorageKey(STORAGE_KEY, ":pc-builder:v1") ??
      window.localStorage.getItem(STORAGE_KEY)
    if (raw === cachedRawStorage) {
      return cachedStoredMap
    }
    cachedRawStorage = raw
    if (!raw) {
      cachedStoredMap = EMPTY_STORED_MAP
      return cachedStoredMap
    }
    const parsed = JSON.parse(raw)
    if (!parsed || typeof parsed !== "object") {
      cachedStoredMap = EMPTY_STORED_MAP
      return cachedStoredMap
    }
    cachedStoredMap = parsed as StoredBuildMap
    return cachedStoredMap
  } catch {
    return EMPTY_STORED_MAP
  }
}

function getServerStoredMap(): StoredBuildMap {
  return EMPTY_STORED_MAP
}

function writeStoredMap(nextMap: StoredBuildMap) {
  if (typeof window === "undefined") return
  try {
    const serialized = JSON.stringify(nextMap)
    cachedRawStorage = serialized
    cachedStoredMap = nextMap
    window.localStorage.setItem(STORAGE_KEY, serialized)
    emitStorageChange()
  } catch {
    // Ignore storage quota / private mode errors gracefully
  }
}

function itemsArrayToMap(items: SerializedBuildItem[]): StoredBuildMap {
  const map: StoredBuildMap = {}
  for (const item of items) {
    map[item.slot] = { handle: item.handle, variantId: item.variantId }
  }
  return map
}

export interface PCBuilderContextValue {
  currentBuild: PCBuildState
  activeSlot: PCBuilderSelectableSlot
  stepDirection: 1 | -1
  setActiveSlot: (slot: PCBuilderSelectableSlot) => void
  goToNextStep: () => void
  goToPreviousStep: () => void
  selectComponent: (
    slot: PCBuilderSlot,
    product: HttpTypes.StoreProduct,
    variant?: HttpTypes.StoreProductVariant
  ) => void
  removeComponent: (slot: PCBuilderSlot) => void
  clearBuild: () => void
  saveBuild: () => void
  getShareUrl: () => string
  shareBuild: () => Promise<void>
  addEntireBuildToCart: () => Promise<void>
  isAddingBuildToCart: boolean
  selectedCount: number
  lastSavedAt: string | null
  productsBySlot: Record<PCBuilderSelectableSlot, HttpTypes.StoreProduct[]>
}

const PCBuilderContext = createContext<PCBuilderContextValue | null>(null)

export function PCBuilderProvider({
  children,
  productsBySlot,
  regionId,
  initialBuildParam,
}: {
  children: React.ReactNode
  productsBySlot: Record<PCBuilderSelectableSlot, HttpTypes.StoreProduct[]>
  regionId: string
  initialBuildParam?: string
}) {
  const { countryCode } = useParams<{ countryCode?: string }>()
  const cartContext = useOptionalCart()
  const isUpdatingCart = cartContext?.isUpdatingCart ?? false

  const [activeSlot, setActiveSlotState] =
    useState<PCBuilderSelectableSlot>("cpu")
  const [stepDirection, setStepDirection] = useState<1 | -1>(1)
  const [lastSavedAt, setLastSavedAt] = useState<string | null>(null)
  const [isAddingBuildToCart, setIsAddingBuildToCart] = useState(false)

  // If user arrives via shared URL (?build=...), keep that override until edited
  const [urlOverrideMap, setUrlOverrideMap] = useState<StoredBuildMap | null>(
    () => {
      const parsed = parseBuildParam(initialBuildParam)
      return parsed.length > 0 ? itemsArrayToMap(parsed) : null
    }
  )

  const storedMap = useSyncExternalStore(
    subscribeStorage,
    readStoredMap,
    getServerStoredMap
  )

  const activeMap = urlOverrideMap ?? storedMap

  const allProductsIndex = useMemo(() => {
    const byHandle = new Map<string, HttpTypes.StoreProduct>()
    for (const step of PC_BUILDER_STEPS) {
      for (const product of productsBySlot[step.slot] ?? []) {
        if (product.handle) {
          byHandle.set(product.handle, product)
        }
      }
    }
    return byHandle
  }, [productsBySlot])

  const resolveSelection = useCallback(
    (
      slot: PCBuilderSlot,
      ref?: { handle: string; variantId?: string }
    ): BuildComponentSelection | null => {
      if (!ref?.handle) return null

      const slotProducts =
        slot === "os"
          ? []
          : productsBySlot[slot as PCBuilderSelectableSlot] ?? []
      const product =
        slotProducts.find((p) => p.handle === ref.handle) ??
        allProductsIndex.get(ref.handle)

      if (!product || !product.variants?.length) {
        return null
      }

      const variant =
        (ref.variantId
          ? product.variants.find((v) => v.id === ref.variantId)
          : undefined) ?? product.variants[0]

      return variant ? { product, variant } : null
    },
    [productsBySlot, allProductsIndex]
  )

  const components: PCBuildComponents = useMemo(
    () => ({
      cpu: resolveSelection("cpu", activeMap.cpu),
      motherboard: resolveSelection("motherboard", activeMap.motherboard),
      ram: resolveSelection("ram", activeMap.ram),
      gpu: resolveSelection("gpu", activeMap.gpu),
      storage: resolveSelection("storage", activeMap.storage),
      case: resolveSelection("case", activeMap.case),
      cooler: resolveSelection("cooler", activeMap.cooler),
      psu: resolveSelection("psu", activeMap.psu),
      os: resolveSelection("os", activeMap.os),
    }),
    [activeMap, resolveSelection]
  )

  const currentBuild: PCBuildState = useMemo(() => {
    const totalWattage = calculateEstimatedWattage(components)
    const totalPrice = calculateTotalBuildPrice(components)
    const compatibilityIssues = evaluateBuildCompatibility(components)
    return {
      ...components,
      totalWattage,
      totalPrice,
      compatibilityIssues,
    }
  }, [components])

  const setActiveSlot = useCallback(
    (nextSlot: PCBuilderSelectableSlot) => {
      const currentIdx = PC_BUILDER_STEPS.findIndex(
        (s) => s.slot === activeSlot
      )
      const nextIdx = PC_BUILDER_STEPS.findIndex((s) => s.slot === nextSlot)
      setStepDirection(nextIdx >= currentIdx ? 1 : -1)
      setActiveSlotState(nextSlot)
    },
    [activeSlot]
  )

  const goToNextStep = useCallback(() => {
    const idx = PC_BUILDER_STEPS.findIndex((s) => s.slot === activeSlot)
    if (idx < PC_BUILDER_STEPS.length - 1) {
      setStepDirection(1)
      setActiveSlotState(PC_BUILDER_STEPS[idx + 1].slot)
    }
  }, [activeSlot])

  const goToPreviousStep = useCallback(() => {
    const idx = PC_BUILDER_STEPS.findIndex((s) => s.slot === activeSlot)
    if (idx > 0) {
      setStepDirection(-1)
      setActiveSlotState(PC_BUILDER_STEPS[idx - 1].slot)
    }
  }, [activeSlot])

  const commitMap = useCallback(
    (nextMap: StoredBuildMap) => {
      if (urlOverrideMap !== null) {
        setUrlOverrideMap(null)
      }
      writeStoredMap(nextMap)
    },
    [urlOverrideMap]
  )

  const selectComponent = useCallback(
    (
      slot: PCBuilderSlot,
      product: HttpTypes.StoreProduct,
      variant?: HttpTypes.StoreProductVariant
    ) => {
      const chosenVariant = variant ?? product.variants?.[0]
      if (!product.handle || !chosenVariant) return

      const nextMap: StoredBuildMap = {
        ...activeMap,
        [slot]: {
          handle: product.handle,
          variantId: chosenVariant.id,
        },
      }
      commitMap(nextMap)
    },
    [activeMap, commitMap]
  )

  const removeComponent = useCallback(
    (slot: PCBuilderSlot) => {
      const nextMap: StoredBuildMap = { ...activeMap }
      delete nextMap[slot]
      commitMap(nextMap)
    },
    [activeMap, commitMap]
  )

  const clearBuild = useCallback(() => {
    commitMap({})
    setLastSavedAt(null)
    toast.info("Cleared all components from your PC build.")
  }, [commitMap])

  const saveBuild = useCallback(() => {
    commitMap({ ...activeMap })
    const timestamp = new Date().toLocaleTimeString("en-AU", {
      hour: "2-digit",
      minute: "2-digit",
    })
    setLastSavedAt(timestamp)
    toast.success("PC build saved to your browser storage.")
  }, [activeMap, commitMap])

  const getShareUrl = useCallback(() => {
    const serialized = serializeBuildToParam(currentBuild)
    const country = countryCode || "au"
    const path = serialized
      ? `/${country}/pc-builder?build=${encodeURIComponent(serialized)}`
      : `/${country}/pc-builder`

    if (typeof window !== "undefined") {
      return `${window.location.origin}${path}`
    }
    return path
  }, [currentBuild, countryCode])

  const shareBuild = useCallback(async () => {
    const shareUrl = getShareUrl()
    try {
      if (typeof window !== "undefined") {
        window.history.replaceState(null, "", shareUrl)
        if (navigator.clipboard?.writeText) {
          await navigator.clipboard.writeText(shareUrl)
          toast.success("Shareable PC build link copied to clipboard.")
          return
        }
      }
      toast.success("Updated page URL with your shareable PC build.")
    } catch {
      toast.info("Share URL updated in your browser address bar.")
    }
  }, [getShareUrl])

  const selectedSelections = useMemo(() => {
    const slots: PCBuilderSlot[] = [
      "cpu",
      "motherboard",
      "ram",
      "gpu",
      "storage",
      "case",
      "cooler",
      "psu",
      "os",
    ]
    return slots
      .map((slot) => currentBuild[slot])
      .filter((sel): sel is BuildComponentSelection => sel !== null)
  }, [currentBuild])

  const selectedCount = selectedSelections.length

  const addEntireBuildToCart = useCallback(async () => {
    if (selectedSelections.length === 0) {
      toast.error("Select at least one component before adding to cart.")
      return
    }

    const outOfStockItems = selectedSelections.filter((sel) => {
      const v = sel.variant
      return (
        v.manage_inventory !== false &&
        v.allow_backorder !== true &&
        (v.inventory_quantity ?? 0) <= 0
      )
    })

    if (outOfStockItems.length > 0) {
      toast.error(
        `Remove or swap out-of-stock part: ${outOfStockItems[0].product.title}`
      )
      return
    }

    setIsAddingBuildToCart(true)
    try {
      await addToCartEventBus.emitCartAdd({
        lineItems: selectedSelections.map((sel) => ({
          productVariant: {
            ...sel.variant,
            product: sel.product,
          },
          quantity: 1,
        })),
        regionId,
      })

      const buildSummary: Record<string, string> = {}
      for (const step of PC_BUILDER_STEPS) {
        const sel = currentBuild[step.slot]
        if (sel?.product?.title) {
          buildSummary[step.slot] = sel.variant.sku
            ? `${sel.product.title} (${sel.variant.sku})`
            : sel.product.title
        }
      }
      await markCartAsCustomPcBuild(buildSummary).catch(() => null)

      toast.success(
        `Added ${selectedSelections.length} custom PC components to your cart.`
      )
    } catch {
      toast.error("Could not add custom build components to cart.")
    } finally {
      setIsAddingBuildToCart(false)
    }
  }, [selectedSelections, currentBuild, regionId])

  const value: PCBuilderContextValue = {
    currentBuild,
    activeSlot,
    stepDirection,
    setActiveSlot,
    goToNextStep,
    goToPreviousStep,
    selectComponent,
    removeComponent,
    clearBuild,
    saveBuild,
    getShareUrl,
    shareBuild,
    addEntireBuildToCart,
    isAddingBuildToCart: isAddingBuildToCart || isUpdatingCart,
    selectedCount,
    lastSavedAt,
    productsBySlot,
  }

  return (
    <PCBuilderContext.Provider value={value}>
      {children}
    </PCBuilderContext.Provider>
  )
}

export function usePCBuilder() {
  const ctx = useContext(PCBuilderContext)
  if (!ctx) {
    throw new Error("usePCBuilder must be used within a PCBuilderProvider")
  }
  return ctx
}
