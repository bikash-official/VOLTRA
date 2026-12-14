import assert from "node:assert/strict"
import test from "node:test"
import {
  calculateEstimatedWattage,
  evaluateBuildCompatibility,
  evaluateCandidateCompatibility,
  parseBuildParam,
  serializeBuildToParam,
  type PCBuildComponents,
} from "../pc-builder/compatibility-engine"

const am5Cpu: any = {
  id: "prod_cpu_am5",
  title: "CoreWave Nova X8 AM5",
  handle: "cw-test-cpu-nova-x8-am5",
  metadata: { socket: "AM5", memory_type: "DDR5", tdp_watts: 120 },
  variants: [
    {
      id: "var_cpu_am5",
      title: "Retail Box",
      inventory_quantity: 10,
      manage_inventory: true,
      calculated_price: { calculated_amount: 549 },
    },
  ],
}

const lga1700Cpu: any = {
  id: "prod_cpu_lga1700",
  title: "CoreLine i7-14K LGA1700",
  handle: "cw-test-cpu-coreline-i7-lga1700",
  metadata: { socket: "LGA1700", memory_type: "DDR4,DDR5", tdp_watts: 180 },
  variants: [
    {
      id: "var_cpu_lga1700",
      title: "Retail Box",
      inventory_quantity: 8,
      manage_inventory: true,
      calculated_price: { calculated_amount: 619 },
    },
  ],
}

const am5Mobo: any = {
  id: "prod_mobo_am5",
  title: "B650M Pro",
  handle: "cw-test-mb-b650m-pro",
  metadata: {
    socket: "AM5",
    memory_type: "DDR5",
    form_factor: "Micro-ATX",
    wattage_draw: 60,
  },
  variants: [
    {
      id: "var_mobo_am5",
      title: "Micro-ATX",
      inventory_quantity: 12,
      manage_inventory: true,
      calculated_price: { calculated_amount: 289 },
    },
  ],
}

const ddr4Ram: any = {
  id: "prod_ram_ddr4",
  title: "32GB DDR4-3600",
  handle: "cw-test-ram-32gb-ddr4-3600",
  metadata: { memory_type: "DDR4", wattage_draw: 12 },
  variants: [
    {
      id: "var_ram_ddr4",
      title: "32GB",
      inventory_quantity: 20,
      manage_inventory: true,
      calculated_price: { calculated_amount: 119 },
    },
  ],
}

const ddr5Ram: any = {
  id: "prod_ram_ddr5",
  title: "32GB DDR5-6000",
  handle: "cw-test-ram-32gb-ddr5-6000",
  metadata: { memory_type: "DDR5", wattage_draw: 15 },
  variants: [
    {
      id: "var_ram_ddr5",
      title: "32GB",
      inventory_quantity: 20,
      manage_inventory: true,
      calculated_price: { calculated_amount: 189 },
    },
  ],
}

const bigGpu: any = {
  id: "prod_gpu_titan",
  title: "Titan X24 358mm GPU",
  handle: "cw-test-gpu-titan-24gb",
  metadata: {
    gpu_length_mm: 358,
    tdp_watts: 450,
    recommended_psu_watts: 850,
  },
  variants: [
    {
      id: "var_gpu_titan",
      title: "Titanium",
      inventory_quantity: 4,
      manage_inventory: true,
      calculated_price: { calculated_amount: 2499 },
    },
  ],
}

const compactCase: any = {
  id: "prod_case_compact",
  title: "Cube SFF mATX Chassis",
  handle: "cw-test-case-compact-matx",
  metadata: {
    supported_form_factors: ["Micro-ATX", "Mini-ITX"],
    max_gpu_length_mm: 330,
    max_cooler_height_mm: 155,
    max_radiator_mm: 240,
  },
  variants: [
    {
      id: "var_case_compact",
      title: "Charcoal",
      inventory_quantity: 14,
      manage_inventory: true,
      calculated_price: { calculated_amount: 129 },
    },
  ],
}

const tallCooler: any = {
  id: "prod_cooler_tall",
  title: "Alpine Pro 162mm Air Cooler",
  handle: "cw-test-cooling-alpine-tower",
  metadata: {
    cooler_type: "Air",
    cooler_height_mm: 162,
    supported_sockets: ["AM5", "LGA1700"],
    wattage_draw: 6,
  },
  variants: [
    {
      id: "var_cooler_tall",
      title: "Anodized Black",
      inventory_quantity: 20,
      manage_inventory: true,
      calculated_price: { calculated_amount: 99 },
    },
  ],
}

const smallPsu: any = {
  id: "prod_psu_550",
  title: "CorePower 550W PSU",
  handle: "cw-test-psu-bronze-550w",
  metadata: { psu_wattage: 550 },
  variants: [
    {
      id: "var_psu_550",
      title: "550W",
      inventory_quantity: 15,
      manage_inventory: true,
      calculated_price: { calculated_amount: 89 },
    },
  ],
}

test("compatibility engine catches CPU socket mismatch and RAM generation mismatch", () => {
  const build: Partial<PCBuildComponents> = {
    cpu: { product: lga1700Cpu, variant: lga1700Cpu.variants[0] },
    motherboard: { product: am5Mobo, variant: am5Mobo.variants[0] },
    ram: { product: ddr4Ram, variant: ddr4Ram.variants[0] },
  }

  const issues = evaluateBuildCompatibility(build)
  assert.ok(issues.some((i) => i.id === "socket-mismatch" && i.severity === "error"))
  assert.ok(
    issues.some((i) => i.id === "ram-generation-mismatch" && i.severity === "error")
  )
})

test("compatibility engine detects GPU length clearance, cooler height clearance, and PSU headroom failures", () => {
  const build: Partial<PCBuildComponents> = {
    cpu: { product: am5Cpu, variant: am5Cpu.variants[0] },
    motherboard: { product: am5Mobo, variant: am5Mobo.variants[0] },
    ram: { product: ddr5Ram, variant: ddr5Ram.variants[0] },
    gpu: { product: bigGpu, variant: bigGpu.variants[0] },
    case: { product: compactCase, variant: compactCase.variants[0] },
    cooler: { product: tallCooler, variant: tallCooler.variants[0] },
    psu: { product: smallPsu, variant: smallPsu.variants[0] },
  }

  const estimated = calculateEstimatedWattage(build)
  // 120 CPU + 60 Mobo + 15 RAM + 450 GPU + 6 Cooler + 40 Overhead = 691W > 550W PSU
  assert.equal(estimated, 691)

  const issues = evaluateBuildCompatibility(build)
  assert.ok(issues.some((i) => i.id === "gpu-length-exceeded" && i.severity === "error"))
  assert.ok(issues.some((i) => i.id === "cooler-height-exceeded" && i.severity === "error"))
  assert.ok(issues.some((i) => i.id === "psu-wattage-insufficient" && i.severity === "error"))
})

test("evaluateCandidateCompatibility flags incompatible motherboard and passes compatible one", () => {
  const currentBuild: Partial<PCBuildComponents> = {
    cpu: { product: lga1700Cpu, variant: lga1700Cpu.variants[0] },
  }

  const badEval = evaluateCandidateCompatibility(
    currentBuild,
    "motherboard",
    am5Mobo,
    am5Mobo.variants[0]
  )
  assert.equal(badEval.status, "incompatible")
  assert.ok(badEval.summary?.includes("Socket mismatch"))

  const goodBuild: Partial<PCBuildComponents> = {
    cpu: { product: am5Cpu, variant: am5Cpu.variants[0] },
  }
  const goodEval = evaluateCandidateCompatibility(
    goodBuild,
    "motherboard",
    am5Mobo,
    am5Mobo.variants[0]
  )
  assert.equal(goodEval.status, "compatible")
})

test("serializeBuildToParam and parseBuildParam round-trip cleanly", () => {
  const serialized = serializeBuildToParam({
    cpu: { product: am5Cpu, variant: am5Cpu.variants[0] },
    motherboard: { product: am5Mobo, variant: am5Mobo.variants[0] },
  })
  const parsed = parseBuildParam(serialized)
  assert.equal(parsed.length, 2)
  assert.deepEqual(parsed[0], {
    slot: "cpu",
    handle: "cw-test-cpu-nova-x8-am5",
    variantId: "var_cpu_am5",
  })
  assert.deepEqual(parsed[1], {
    slot: "motherboard",
    handle: "cw-test-mb-b650m-pro",
    variantId: "var_mobo_am5",
  })
})
