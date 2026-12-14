import { HttpTypes } from "@medusajs/types"

export type PCBuilderSlot =
  | "cpu"
  | "motherboard"
  | "ram"
  | "gpu"
  | "storage"
  | "case"
  | "cooler"
  | "psu"
  | "os"

export type PCBuilderSelectableSlot = Exclude<PCBuilderSlot, "os">

export interface PCBuilderStepMeta {
  slot: PCBuilderSelectableSlot
  stepNumber: number
  label: string
  shortLabel: string
  description: string
  categoryHandles: string[]
  requiredForCompleteBuild: boolean
}

export const PC_BUILDER_STEPS: PCBuilderStepMeta[] = [
  {
    slot: "cpu",
    stepNumber: 1,
    label: "Processor (CPU)",
    shortLabel: "CPU",
    description: "Select your desktop processor socket & core architecture.",
    categoryHandles: ["cpus"],
    requiredForCompleteBuild: true,
  },
  {
    slot: "motherboard",
    stepNumber: 2,
    label: "Motherboard",
    shortLabel: "Motherboard",
    description: "Matched by CPU socket, DDR generation, and chassis form factor.",
    categoryHandles: ["motherboards"],
    requiredForCompleteBuild: true,
  },
  {
    slot: "ram",
    stepNumber: 3,
    label: "Memory (RAM)",
    shortLabel: "RAM",
    description: "Verify DDR4 / DDR5 generation matches your motherboard.",
    categoryHandles: ["ram"],
    requiredForCompleteBuild: true,
  },
  {
    slot: "gpu",
    stepNumber: 4,
    label: "Graphics Card (GPU)",
    shortLabel: "GPU",
    description: "Checked against case length clearance and PSU wattage headroom.",
    categoryHandles: ["gpus"],
    requiredForCompleteBuild: false,
  },
  {
    slot: "storage",
    stepNumber: 5,
    label: "Storage (SSD / HDD)",
    shortLabel: "Storage",
    description: "NVMe M.2 solid-state and high-capacity SATA drives.",
    categoryHandles: ["ssds", "hdds"],
    requiredForCompleteBuild: true,
  },
  {
    slot: "case",
    stepNumber: 6,
    label: "PC Case",
    shortLabel: "Case",
    description: "Evaluated for motherboard size, GPU length, and cooler clearance.",
    categoryHandles: ["cases"],
    requiredForCompleteBuild: true,
  },
  {
    slot: "cooler",
    stepNumber: 7,
    label: "CPU Cooler",
    shortLabel: "Cooler",
    description: "Air tower height and AIO radiator fitment checked against case.",
    categoryHandles: ["cooling"],
    requiredForCompleteBuild: true,
  },
  {
    slot: "psu",
    stepNumber: 8,
    label: "Power Supply (PSU)",
    shortLabel: "PSU",
    description: "Sized for total system draw plus a recommended 20% headroom.",
    categoryHandles: ["power-supplies"],
    requiredForCompleteBuild: true,
  },
]

export const SLOT_LABELS: Record<PCBuilderSlot, string> = {
  cpu: "CPU",
  motherboard: "Motherboard",
  ram: "RAM",
  gpu: "GPU",
  storage: "Storage",
  case: "Case",
  cooler: "CPU Cooler",
  psu: "PSU",
  os: "Operating System",
}

export interface BuildComponentSelection {
  product: HttpTypes.StoreProduct
  variant: HttpTypes.StoreProductVariant
}

export interface CompatibilityWarning {
  id: string
  severity: "error" | "warning" | "info"
  component: string
  relatedSlots?: PCBuilderSlot[]
  message: string
}

export interface PCBuildComponents {
  cpu: BuildComponentSelection | null
  motherboard: BuildComponentSelection | null
  ram: BuildComponentSelection | null
  gpu: BuildComponentSelection | null
  storage: BuildComponentSelection | null
  case: BuildComponentSelection | null
  cooler: BuildComponentSelection | null
  psu: BuildComponentSelection | null
  os: BuildComponentSelection | null
}

export interface PCBuildState extends PCBuildComponents {
  totalWattage: number
  totalPrice: number
  compatibilityIssues: CompatibilityWarning[]
}

export interface HardwareSpecs {
  socket?: string
  memoryTypes: string[]
  formFactor?: string
  supportedFormFactors: string[]
  tdpWatts?: number
  wattageDraw?: number
  gpuLengthMm?: number
  maxGpuLengthMm?: number
  coolerHeightMm?: number
  maxCoolerHeightMm?: number
  radiatorSizeMm?: number
  maxRadiatorMm?: number
  psuWattage?: number
  recommendedPsuWatts?: number
  supportedSockets: string[]
  coolerType?: string
  storageInterface?: string
}

const DEFAULT_SYSTEM_OVERHEAD_WATTS = 40

function normalizeList(raw: unknown): string[] {
  if (!raw) return []
  if (Array.isArray(raw)) {
    return raw
      .map((item) => String(item).trim())
      .filter(Boolean)
  }
  if (typeof raw === "string") {
    return raw
      .split(/[,/|]+/)
      .map((s) => s.trim())
      .filter(Boolean)
  }
  return [String(raw).trim()].filter(Boolean)
}

function toNumber(raw: unknown): number | undefined {
  if (typeof raw === "number" && Number.isFinite(raw)) {
    return raw
  }
  if (typeof raw === "string") {
    const match = raw.match(/[\d.]+/)
    if (match) {
      const parsed = Number.parseFloat(match[0])
      if (Number.isFinite(parsed)) {
        return parsed
      }
    }
  }
  return undefined
}

function normalizeToken(value: string): string {
  return value.trim().toUpperCase().replace(/\s+/g, "")
}

export function extractHardwareSpecs(
  product: HttpTypes.StoreProduct,
  variant?: HttpTypes.StoreProductVariant | null
): HardwareSpecs {
  const productMeta = (product.metadata ?? {}) as Record<string, unknown>
  const variantMeta = (variant?.metadata ?? {}) as Record<string, unknown>
  const merged = { ...productMeta, ...variantMeta }

  const combinedText = [
    product.title,
    product.description,
    variant?.title,
    ...(product.tags?.map((t) => t.value) ?? []),
  ]
    .filter(Boolean)
    .join(" ")

  // Socket
  let socket =
    typeof merged.socket === "string" && merged.socket.trim()
      ? normalizeToken(merged.socket)
      : undefined
  if (!socket) {
    const socketMatch = combinedText.match(/\b(AM5|AM4|LGA\s?\d{4})\b/i)
    if (socketMatch) {
      socket = normalizeToken(socketMatch[1])
    }
  }

  // Memory types (DDR4 / DDR5)
  let memoryTypes = normalizeList(merged.memory_type).map(normalizeToken)
  if (memoryTypes.length === 0) {
    const matches = combinedText.match(/\bDDR[45]\b/gi)
    if (matches) {
      memoryTypes = Array.from(new Set(matches.map(normalizeToken)))
    }
  }

  // Motherboard form factor
  let formFactor =
    typeof merged.form_factor === "string" && merged.form_factor.trim()
      ? merged.form_factor.trim()
      : undefined
  if (!formFactor && variant?.title) {
    const ffMatch = variant.title.match(
      /\b(Mini-ITX|Micro-ATX|E-ATX|mATX|ATX)\b/i
    )
    if (ffMatch) {
      formFactor = ffMatch[1]
    }
  }
  if (!formFactor) {
    const ffMatch = combinedText.match(
      /\b(Mini-ITX|Micro-ATX|E-ATX|mATX|ATX)\b/i
    )
    if (ffMatch) {
      formFactor = ffMatch[1]
    }
  }

  // Case supported form factors
  const supportedFormFactors = normalizeList(
    merged.supported_form_factors
  ).map((v) => v.toLowerCase())

  // Wattages
  const tdpWatts = toNumber(merged.tdp_watts)
  const wattageDraw = toNumber(merged.wattage_draw)

  // PSU wattage (prefer variant metadata or parse variant title e.g. "1000W")
  let psuWattage = toNumber(merged.psu_wattage)
  if (variant?.title) {
    const variantWattMatch = variant.title.match(/\b(\d{3,4})\s*W\b/i)
    if (variantWattMatch && !variantMeta.psu_wattage) {
      psuWattage = Number.parseInt(variantWattMatch[1], 10)
    }
  }
  if (!psuWattage) {
    const titleWattMatch = combinedText.match(/\b(\d{3,4})\s*W\b/i)
    if (titleWattMatch) {
      psuWattage = Number.parseInt(titleWattMatch[1], 10)
    }
  }

  // Clearances & radiator dimensions
  const gpuLengthMm = toNumber(merged.gpu_length_mm)
  const maxGpuLengthMm = toNumber(merged.max_gpu_length_mm)
  const coolerHeightMm = toNumber(merged.cooler_height_mm)
  const maxCoolerHeightMm = toNumber(merged.max_cooler_height_mm)

  let radiatorSizeMm = toNumber(merged.radiator_size_mm)
  if (variant?.title && !variantMeta.radiator_size_mm) {
    const radMatch = variant.title.match(/\b(120|240|280|360|420)\s*mm\b/i)
    if (radMatch) {
      radiatorSizeMm = Number.parseInt(radMatch[1], 10)
    }
  }

  const maxRadiatorMm = toNumber(merged.max_radiator_mm)
  const recommendedPsuWatts = toNumber(merged.recommended_psu_watts)
  const supportedSockets = normalizeList(merged.supported_sockets).map(
    normalizeToken
  )

  return {
    socket,
    memoryTypes,
    formFactor,
    supportedFormFactors,
    tdpWatts,
    wattageDraw,
    gpuLengthMm,
    maxGpuLengthMm,
    coolerHeightMm,
    maxCoolerHeightMm,
    radiatorSizeMm,
    maxRadiatorMm,
    psuWattage,
    recommendedPsuWatts,
    supportedSockets,
    coolerType:
      typeof merged.cooler_type === "string" ? merged.cooler_type : undefined,
    storageInterface:
      typeof merged.storage_interface === "string"
        ? merged.storage_interface
        : undefined,
  }
}

export function getComponentEstimatedDraw(
  slot: PCBuilderSlot,
  selection: BuildComponentSelection | null
): number {
  if (!selection || slot === "case" || slot === "psu" || slot === "os") {
    return 0
  }

  const specs = extractHardwareSpecs(selection.product, selection.variant)
  if (typeof specs.tdpWatts === "number") return specs.tdpWatts
  if (typeof specs.wattageDraw === "number") return specs.wattageDraw

  switch (slot) {
    case "cpu":
      return 105
    case "gpu":
      return 220
    case "motherboard":
      return 60
    case "ram":
      return 12
    case "storage":
      return 8
    case "cooler":
      return 12
    default:
      return 0
  }
}

export function calculateEstimatedWattage(
  components: Partial<PCBuildComponents>
): number {
  const slots: PCBuilderSlot[] = [
    "cpu",
    "motherboard",
    "ram",
    "gpu",
    "storage",
    "cooler",
  ]
  const componentDraw = slots.reduce((sum, slot) => {
    return sum + getComponentEstimatedDraw(slot, components[slot] ?? null)
  }, 0)

  if (componentDraw === 0) {
    return 0
  }

  return componentDraw + DEFAULT_SYSTEM_OVERHEAD_WATTS
}

export function getSelectionPrice(
  selection: BuildComponentSelection | null
): number {
  if (!selection) return 0
  const amount = selection.variant.calculated_price?.calculated_amount
  return typeof amount === "number" && Number.isFinite(amount) ? amount : 0
}

export function calculateTotalBuildPrice(
  components: Partial<PCBuildComponents>
): number {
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
  return slots.reduce(
    (sum, slot) => sum + getSelectionPrice(components[slot] ?? null),
    0
  )
}

function normalizeFormFactor(ff: string): string {
  const lower = ff.trim().toLowerCase()
  if (lower === "matx" || lower === "micro-atx") return "micro-atx"
  if (lower === "mitx" || lower === "mini-itx") return "mini-itx"
  if (lower === "eatx" || lower === "e-atx") return "e-atx"
  return lower
}

export function evaluateBuildCompatibility(
  components: Partial<PCBuildComponents>
): CompatibilityWarning[] {
  const issues: CompatibilityWarning[] = []

  const cpuSpecs = components.cpu
    ? extractHardwareSpecs(components.cpu.product, components.cpu.variant)
    : null
  const moboSpecs = components.motherboard
    ? extractHardwareSpecs(
        components.motherboard.product,
        components.motherboard.variant
      )
    : null
  const ramSpecs = components.ram
    ? extractHardwareSpecs(components.ram.product, components.ram.variant)
    : null
  const gpuSpecs = components.gpu
    ? extractHardwareSpecs(components.gpu.product, components.gpu.variant)
    : null
  const caseSpecs = components.case
    ? extractHardwareSpecs(components.case.product, components.case.variant)
    : null
  const coolerSpecs = components.cooler
    ? extractHardwareSpecs(components.cooler.product, components.cooler.variant)
    : null
  const psuSpecs = components.psu
    ? extractHardwareSpecs(components.psu.product, components.psu.variant)
    : null

  // 1. Socket Match: CPU socket MUST match Motherboard socket
  if (cpuSpecs?.socket && moboSpecs?.socket) {
    if (cpuSpecs.socket !== moboSpecs.socket) {
      issues.push({
        id: "socket-mismatch",
        severity: "error",
        component: "CPU & Motherboard",
        relatedSlots: ["cpu", "motherboard"],
        message: `Socket mismatch: ${components.cpu!.product.title} uses ${cpuSpecs.socket}, whereas ${components.motherboard!.product.title} requires ${moboSpecs.socket}.`,
      })
    }
  }

  // 2. RAM Generation: Motherboard memory type MUST match RAM generation
  if (
    moboSpecs &&
    moboSpecs.memoryTypes.length > 0 &&
    ramSpecs &&
    ramSpecs.memoryTypes.length > 0
  ) {
    const overlap = ramSpecs.memoryTypes.some((t) =>
      moboSpecs.memoryTypes.includes(t)
    )
    if (!overlap) {
      issues.push({
        id: "ram-generation-mismatch",
        severity: "error",
        component: "Motherboard & RAM",
        relatedSlots: ["motherboard", "ram"],
        message: `Memory generation mismatch: Motherboard supports ${moboSpecs.memoryTypes.join("/")} only, cannot install ${ramSpecs.memoryTypes.join("/")} RAM.`,
      })
    }
  }

  // CPU memory controller check against RAM if CPU specifies memory types
  if (
    cpuSpecs &&
    cpuSpecs.memoryTypes.length > 0 &&
    ramSpecs &&
    ramSpecs.memoryTypes.length > 0
  ) {
    const cpuRamOverlap = ramSpecs.memoryTypes.some((t) =>
      cpuSpecs.memoryTypes.includes(t)
    )
    if (!cpuRamOverlap) {
      issues.push({
        id: "cpu-ram-mismatch",
        severity: "error",
        component: "CPU & RAM",
        relatedSlots: ["cpu", "ram"],
        message: `Memory support mismatch: ${components.cpu!.product.title} supports ${cpuSpecs.memoryTypes.join("/")} only, incompatible with ${ramSpecs.memoryTypes.join("/")} RAM.`,
      })
    }
  }

  // 3. Motherboard Form Factor vs Case support
  if (
    moboSpecs?.formFactor &&
    caseSpecs &&
    caseSpecs.supportedFormFactors.length > 0
  ) {
    const moboFf = normalizeFormFactor(moboSpecs.formFactor)
    const supported = caseSpecs.supportedFormFactors.map(normalizeFormFactor)
    if (!supported.includes(moboFf)) {
      issues.push({
        id: "case-form-factor-mismatch",
        severity: "error",
        component: "Motherboard & Case",
        relatedSlots: ["motherboard", "case"],
        message: `Form factor mismatch: ${moboSpecs.formFactor} motherboard will not fit inside this chassis (supports ${caseSpecs.supportedFormFactors.join(", ")}).`,
      })
    }
  }

  // 4. Physical Clearance: GPU length <= Case max GPU length
  if (
    typeof gpuSpecs?.gpuLengthMm === "number" &&
    typeof caseSpecs?.maxGpuLengthMm === "number"
  ) {
    const diff = caseSpecs.maxGpuLengthMm - gpuSpecs.gpuLengthMm
    if (diff < 0) {
      issues.push({
        id: "gpu-length-exceeded",
        severity: "error",
        component: "GPU & Case",
        relatedSlots: ["gpu", "case"],
        message: `GPU physical clearance exceeded: ${gpuSpecs.gpuLengthMm}mm card exceeds the chassis maximum GPU length of ${caseSpecs.maxGpuLengthMm}mm.`,
      })
    } else if (diff <= 15) {
      issues.push({
        id: "gpu-length-tight",
        severity: "warning",
        component: "GPU & Case",
        relatedSlots: ["gpu", "case"],
        message: `Tight GPU fit: ${gpuSpecs.gpuLengthMm}mm GPU leaves only ${diff}mm of front clearance inside the ${caseSpecs.maxGpuLengthMm}mm chassis.`,
      })
    }
  }

  // 5. Physical Clearance: CPU Cooler height & AIO radiator clearance + Socket
  if (coolerSpecs && caseSpecs) {
    if (
      typeof coolerSpecs.coolerHeightMm === "number" &&
      typeof caseSpecs.maxCoolerHeightMm === "number"
    ) {
      const heightDiff =
        caseSpecs.maxCoolerHeightMm - coolerSpecs.coolerHeightMm
      if (heightDiff < 0) {
        issues.push({
          id: "cooler-height-exceeded",
          severity: "error",
          component: "Cooler & Case",
          relatedSlots: ["cooler", "case"],
          message: `Cooler height clearance exceeded: ${coolerSpecs.coolerHeightMm}mm CPU cooler exceeds case maximum of ${caseSpecs.maxCoolerHeightMm}mm.`,
        })
      } else if (heightDiff <= 10 && coolerSpecs.coolerType !== "AIO") {
        issues.push({
          id: "cooler-height-tight",
          severity: "warning",
          component: "Cooler & Case",
          relatedSlots: ["cooler", "case"],
          message: `Tight cooler clearance: ${coolerSpecs.coolerHeightMm}mm cooler leaves ${heightDiff}mm to the side panel.`,
        })
      }
    }

    if (
      typeof coolerSpecs.radiatorSizeMm === "number" &&
      typeof caseSpecs.maxRadiatorMm === "number" &&
      coolerSpecs.radiatorSizeMm > caseSpecs.maxRadiatorMm
    ) {
      issues.push({
        id: "radiator-size-exceeded",
        severity: "error",
        component: "Cooler & Case",
        relatedSlots: ["cooler", "case"],
        message: `Radiator clearance exceeded: ${coolerSpecs.radiatorSizeMm}mm AIO radiator exceeds chassis max radiator support of ${caseSpecs.maxRadiatorMm}mm.`,
      })
    }
  }

  const targetSocket = cpuSpecs?.socket || moboSpecs?.socket
  if (
    coolerSpecs &&
    coolerSpecs.supportedSockets.length > 0 &&
    targetSocket &&
    !coolerSpecs.supportedSockets.includes(targetSocket)
  ) {
    issues.push({
      id: "cooler-socket-unsupported",
      severity: "error",
      component: "CPU Cooler",
      relatedSlots: ["cooler", cpuSpecs?.socket ? "cpu" : "motherboard"],
      message: `Cooler bracket mismatch: Selected cooler does not list ${targetSocket} mounting support.`,
    })
  }

  // 6. Power Headroom: Estimated draw <= PSU wattage (20% safety margin recommended)
  const estimatedDraw = calculateEstimatedWattage(components)
  const recommendedWithMargin = Math.ceil(estimatedDraw * 1.2)

  if (typeof psuSpecs?.psuWattage === "number" && estimatedDraw > 0) {
    if (psuSpecs.psuWattage < estimatedDraw) {
      issues.push({
        id: "psu-wattage-insufficient",
        severity: "error",
        component: "Power Supply (PSU)",
        relatedSlots: ["psu", "gpu", "cpu"],
        message: `Insufficient power capacity: Estimated system draw is ${estimatedDraw}W, which exceeds the ${psuSpecs.psuWattage}W PSU rating.`,
      })
    } else if (psuSpecs.psuWattage < recommendedWithMargin) {
      issues.push({
        id: "psu-headroom-low",
        severity: "warning",
        component: "Power Supply (PSU)",
        relatedSlots: ["psu"],
        message: `Low PSU safety margin: Estimated draw is ${estimatedDraw}W (${recommendedWithMargin}W recommended for 20% headroom on a ${psuSpecs.psuWattage}W PSU).`,
      })
    } else if (
      typeof gpuSpecs?.recommendedPsuWatts === "number" &&
      psuSpecs.psuWattage < gpuSpecs.recommendedPsuWatts
    ) {
      issues.push({
        id: "psu-below-gpu-recommendation",
        severity: "warning",
        component: "GPU & PSU",
        relatedSlots: ["psu", "gpu"],
        message: `Below GPU manufacturer recommendation: GPU specifies at least a ${gpuSpecs.recommendedPsuWatts}W PSU (selected ${psuSpecs.psuWattage}W).`,
      })
    }
  }

  // 7. Inventory stock check across selected variants
  const allSlots: PCBuilderSlot[] = [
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
  for (const slot of allSlots) {
    const sel = components[slot]
    if (!sel) continue
    const v = sel.variant
    if (
      v.manage_inventory !== false &&
      v.allow_backorder !== true &&
      (v.inventory_quantity ?? 0) <= 0
    ) {
      issues.push({
        id: `oos-${slot}`,
        severity: "warning",
        component: SLOT_LABELS[slot],
        relatedSlots: [slot],
        message: `${sel.product.title} (${v.title}) is currently out of stock.`,
      })
    }
  }

  return issues
}

export type CandidateCompatibilityStatus =
  | "compatible"
  | "warning"
  | "incompatible"

export interface CandidateEvaluation {
  status: CandidateCompatibilityStatus
  issues: CompatibilityWarning[]
  summary?: string
}

export function evaluateCandidateCompatibility(
  currentComponents: Partial<PCBuildComponents>,
  slot: PCBuilderSlot,
  product: HttpTypes.StoreProduct,
  variant?: HttpTypes.StoreProductVariant | null
): CandidateEvaluation {
  const chosenVariant = variant ?? product.variants?.[0]
  if (!chosenVariant) {
    return { status: "compatible", issues: [] }
  }

  const simulated: Partial<PCBuildComponents> = {
    ...currentComponents,
    [slot]: {
      product,
      variant: chosenVariant,
    },
  }

  const allIssues = evaluateBuildCompatibility(simulated)
  const slotIssues = allIssues.filter(
    (issue) => !issue.relatedSlots || issue.relatedSlots.includes(slot)
  )

  const errors = slotIssues.filter((i) => i.severity === "error")
  const warnings = slotIssues.filter((i) => i.severity === "warning")

  if (errors.length > 0) {
    return {
      status: "incompatible",
      issues: slotIssues,
      summary: errors[0].message,
    }
  }

  if (warnings.length > 0) {
    return {
      status: "warning",
      issues: slotIssues,
      summary: warnings[0].message,
    }
  }

  return {
    status: "compatible",
    issues: [],
  }
}

export function buildComponentSpecChips(
  slot: PCBuilderSlot,
  product: HttpTypes.StoreProduct,
  variant?: HttpTypes.StoreProductVariant | null
): string[] {
  const specs = extractHardwareSpecs(product, variant)
  const chips: string[] = []

  switch (slot) {
    case "cpu":
      if (specs.socket) chips.push(specs.socket)
      if (specs.memoryTypes.length) chips.push(specs.memoryTypes.join("/"))
      if (specs.tdpWatts) chips.push(`${specs.tdpWatts}W TDP`)
      break
    case "motherboard":
      if (specs.socket) chips.push(specs.socket)
      if (specs.memoryTypes.length) chips.push(specs.memoryTypes.join("/"))
      if (specs.formFactor) chips.push(specs.formFactor)
      break
    case "ram":
      if (specs.memoryTypes.length) chips.push(specs.memoryTypes.join("/"))
      if (variant?.title) chips.push(variant.title)
      break
    case "gpu":
      if (specs.gpuLengthMm) chips.push(`${specs.gpuLengthMm}mm`)
      if (specs.tdpWatts) chips.push(`${specs.tdpWatts}W TDP`)
      if (specs.recommendedPsuWatts)
        chips.push(`${specs.recommendedPsuWatts}W+ PSU`)
      break
    case "storage":
      if (specs.storageInterface) chips.push(specs.storageInterface)
      if (variant?.title) chips.push(variant.title)
      break
    case "case":
      if (specs.supportedFormFactors.length)
        chips.push(specs.supportedFormFactors.join("/").toUpperCase())
      if (specs.maxGpuLengthMm) chips.push(`GPU ≤ ${specs.maxGpuLengthMm}mm`)
      if (specs.maxCoolerHeightMm)
        chips.push(`Cooler ≤ ${specs.maxCoolerHeightMm}mm`)
      break
    case "cooler":
      if (specs.radiatorSizeMm) chips.push(`${specs.radiatorSizeMm}mm AIO`)
      else if (specs.coolerHeightMm) chips.push(`${specs.coolerHeightMm}mm Tower`)
      if (specs.supportedSockets.length)
        chips.push(specs.supportedSockets.slice(0, 2).join("/"))
      break
    case "psu":
      if (specs.psuWattage) chips.push(`${specs.psuWattage}W`)
      chips.push("80+ Rated")
      break
    default:
      break
  }

  return chips.slice(0, 3)
}

export interface SerializedBuildItem {
  slot: PCBuilderSlot
  handle: string
  variantId?: string
}

const VALID_SLOTS = new Set<PCBuilderSlot>([
  "cpu",
  "motherboard",
  "ram",
  "gpu",
  "storage",
  "case",
  "cooler",
  "psu",
  "os",
])

export function serializeBuildToParam(
  components: Partial<PCBuildComponents>
): string {
  const parts: string[] = []
  for (const slot of VALID_SLOTS) {
    const sel = components[slot]
    if (!sel?.product?.handle) continue
    parts.push(`${slot}:${sel.product.handle}~${sel.variant.id}`)
  }
  return parts.join(",")
}

export function parseBuildParam(rawParam?: string | null): SerializedBuildItem[] {
  if (!rawParam || !rawParam.trim()) {
    return []
  }

  const items: SerializedBuildItem[] = []
  const entries = rawParam.split(",").filter(Boolean)

  for (const entry of entries) {
    const colonIdx = entry.indexOf(":")
    if (colonIdx <= 0) continue

    const slotRaw = entry.slice(0, colonIdx).trim() as PCBuilderSlot
    if (!VALID_SLOTS.has(slotRaw)) continue

    const rest = entry.slice(colonIdx + 1).trim()
    const [handle, variantId] = rest.split("~")
    if (!handle) continue

    items.push({
      slot: slotRaw,
      handle,
      variantId: variantId || undefined,
    })
  }

  return items
}
