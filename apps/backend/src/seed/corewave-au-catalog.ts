export type SeedCategoryDef = {
  name: string;
  handle: string;
  description: string;
};

export type SeedVariantDef = {
  title: string;
  sku: string;
  mpn: string;
  options: Record<string, string>;
  audPrice: number;
  usdPrice: number;
  stockQuantity: number;
  manageInventory?: boolean;
  allowBackorder?: boolean;
  specs?: Record<string, string | number | boolean | string[]>;
};

export type SeedProductDef = {
  title: string;
  handle: string;
  categoryHandle: string;
  collectionHandle?: string;
  taxExempt?: boolean;
  brand: string;
  mpn: string;
  warranty: string;
  description: string;
  imageFile: string;
  weight: number;
  options: { title: string; values: string[] }[];
  variants: SeedVariantDef[];
  tags?: string[];
  specs?: Record<string, string | number | boolean | string[]>;
};

export type SeedCollectionDef = {
  title: string;
  handle: string;
};

export const COREWAVE_COLLECTIONS: SeedCollectionDef[] = [
  { title: "Featured Hardware", handle: "featured" },
  { title: "Custom Build Essentials", handle: "build-essentials" },
  { title: "Flash Deals", handle: "flash-deals" },
  { title: "Combo Deals", handle: "combo-deals" },
  { title: "Open Box Deals", handle: "open-box" },
  { title: "Refurbished Products", handle: "refurbished" },
  { title: "Bundle Deals", handle: "bundles" },
  { title: "New Arrivals", handle: "new-arrivals" },
  { title: "Products on Special", handle: "specials" },
  { title: "Clearance", handle: "clearance" },
];

export const COREWAVE_CATEGORIES: SeedCategoryDef[] = [
  {
    name: "CPUs",
    handle: "cpus",
    description: "Desktop and workstation processors (test development catalogue).",
  },
  {
    name: "GPUs",
    handle: "gpus",
    description: "Discrete graphics cards for gaming and compute (test catalogue).",
  },
  {
    name: "Motherboards",
    handle: "motherboards",
    description: "ATX, Micro-ATX, and Mini-ITX motherboards (test catalogue).",
  },
  {
    name: "RAM",
    handle: "ram",
    description: "DDR4 and DDR5 memory kits (test catalogue).",
  },
  {
    name: "SSDs",
    handle: "ssds",
    description: "NVMe M.2 and SATA solid-state drives (test catalogue).",
  },
  {
    name: "HDDs",
    handle: "hdds",
    description: "Desktop, NAS, and enterprise hard drives (test catalogue).",
  },
  {
    name: "Gaming PCs",
    handle: "gaming-pcs",
    description: "Preconfigured CoreWave desktop systems (test catalogue).",
  },
  {
    name: "Laptops",
    handle: "laptops",
    description: "Workstation, gaming, and business notebooks (test catalogue).",
  },
  {
    name: "Monitors",
    handle: "monitors",
    description: "OLED, 4K, and high-refresh gaming displays (test catalogue).",
  },
  {
    name: "Cooling",
    handle: "cooling",
    description: "Air coolers, AIO liquid coolers, and chassis fans (test catalogue).",
  },
  {
    name: "Cases",
    handle: "cases",
    description: "Mid-tower, full-tower, and SFF PC cases (test catalogue).",
  },
  {
    name: "Power Supplies",
    handle: "power-supplies",
    description: "Modular ATX 3.0 and SFX power supplies (test catalogue).",
  },
  {
    name: "Peripherals",
    handle: "peripherals",
    description: "Keyboards, mice, headsets, and desktop accessories (test catalogue).",
  },
  {
    name: "Networking",
    handle: "networking",
    description: "Wi-Fi 7 routers, switches, and network adapters (test catalogue).",
  },
];

export const COREWAVE_TEST_PRODUCTS: SeedProductDef[] = [
  {
    title: "CoreWave Test CPU — Nova X8 8-Core AM5 Processor",
    handle: "cw-test-cpu-nova-x8-am5",
    categoryHandle: "cpus",
    collectionHandle: "featured",
    brand: "CoreWave Silicon (Test)",
    mpn: "CW-CPU-NX8-AM5",
    warranty: "3-Year Local Dev Placeholder Warranty",
    description:
      "8-core, 16-thread AM5 desktop processor rated at 120 W TDP with native DDR5 memory controller and PCIe 5.0 lanes. Suitable for high-refresh gaming towers and compact developer workstations. (Sandbox test SKU.)",
    imageFile: "corewave-cpu.svg",
    weight: 180,
    options: [{ title: "Edition", values: ["Retail Box", "Tray OEM"] }],
    variants: [
      {
        title: "Retail Box",
        sku: "CW-CPU-NX8-BOX",
        mpn: "CW-CPU-NX8-AM5-BOX",
        options: { Edition: "Retail Box" },
        audPrice: 549,
        usdPrice: 359,
        stockQuantity: 24,
      },
      {
        title: "Tray OEM",
        sku: "CW-CPU-NX8-TRAY",
        mpn: "CW-CPU-NX8-AM5-OEM",
        options: { Edition: "Tray OEM" },
        audPrice: 519,
        usdPrice: 339,
        stockQuantity: 10,
      },
    ],
    tags: ["AM5", "8-Core", "Build Essential"],
    specs: {
      pc_slot: "cpu",
      socket: "AM5",
      memory_type: "DDR5",
      tdp_watts: 120,
      cores: "8 Cores / 16 Threads",
    },
  },
  {
    title: "CoreWave Test CPU — CoreLine i7-14K 20-Core LGA1700 Processor",
    handle: "cw-test-cpu-coreline-i7-lga1700",
    categoryHandle: "cpus",
    collectionHandle: "build-essentials",
    brand: "CoreWave Silicon (Test)",
    mpn: "CW-CPU-CL14K-LGA1700",
    warranty: "3-Year Local Dev Placeholder Warranty",
    description:
      "20-core, 28-thread LGA1700 desktop processor rated at 180 W TDP supporting both DDR4 and DDR5 chipsets for multi-threaded rendering and productivity rigs. Requires an LGA1700 motherboard. (Sandbox test SKU.)",
    imageFile: "corewave-cpu.svg",
    weight: 190,
    options: [{ title: "Edition", values: ["Retail Box"] }],
    variants: [
      {
        title: "Retail Box",
        sku: "CW-CPU-CL14K-BOX",
        mpn: "CW-CPU-CL14K-LGA1700",
        options: { Edition: "Retail Box" },
        audPrice: 619,
        usdPrice: 405,
        stockQuantity: 15,
      },
    ],
    tags: ["LGA1700", "20-Core", "Desktop CPU"],
    specs: {
      pc_slot: "cpu",
      socket: "LGA1700",
      memory_type: "DDR4,DDR5",
      tdp_watts: 180,
      cores: "20 Cores / 28 Threads",
    },
  },
  {
    title: "CoreWave Test GPU — Apex RTX-Class 16GB GDDR6X Graphics Card",
    handle: "cw-test-gpu-apex-16gb",
    categoryHandle: "gpus",
    collectionHandle: "featured",
    brand: "CoreWave Graphics (Test)",
    mpn: "CW-GPU-APX16",
    warranty: "3-Year Local Dev Placeholder Warranty",
    description:
      "Triple-fan 16 GB GDDR6X discrete graphics card (325 mm length, 320 W TDP) engineered for 1440p high-refresh and 4K hardware-accelerated workflows. Recommended minimum 750 W ATX 3.0 PSU. (Sandbox test SKU.)",
    imageFile: "corewave-gpu.svg",
    weight: 1450,
    options: [{ title: "Finish", values: ["Graphite", "Arctic White"] }],
    variants: [
      {
        title: "Graphite",
        sku: "CW-GPU-APX16-GR",
        mpn: "CW-GPU-APX16-GR",
        options: { Finish: "Graphite" },
        audPrice: 1299,
        usdPrice: 849,
        stockQuantity: 14,
      },
      {
        title: "Arctic White",
        sku: "CW-GPU-APX16-WH",
        mpn: "CW-GPU-APX16-WH",
        options: { Finish: "Arctic White" },
        audPrice: 1349,
        usdPrice: 879,
        stockQuantity: 3, // Low stock sample for UI testing
      },
    ],
    tags: ["16GB VRAM", "PCIe 4.0", "Featured"],
    specs: {
      pc_slot: "gpu",
      gpu_length_mm: 325,
      tdp_watts: 320,
      recommended_psu_watts: 750,
      vram: "16GB GDDR6X",
    },
  },
  {
    title: "CoreWave Test GPU — Pulse 8GB Compact Dual-Fan Graphics Card",
    handle: "cw-test-gpu-pulse-8gb",
    categoryHandle: "gpus",
    collectionHandle: "flash-deals",
    brand: "CoreWave Graphics (Test)",
    mpn: "CW-GPU-PLS8",
    warranty: "3-Year Local Dev Placeholder Warranty",
    description:
      "Compact 245 mm dual-fan 8 GB GDDR6 graphics card drawing 190 W TDP, optimised for Micro-ATX and SFF enclosures targeting 1080p/1440p displays on a 550 W+ power supply. (Sandbox test SKU.)",
    imageFile: "corewave-gpu.svg",
    weight: 980,
    options: [{ title: "Finish", values: ["Matte Black"] }],
    variants: [
      {
        title: "Matte Black",
        sku: "CW-GPU-PLS8-BK",
        mpn: "CW-GPU-PLS8-BK",
        options: { Finish: "Matte Black" },
        audPrice: 549,
        usdPrice: 359,
        stockQuantity: 22,
      },
    ],
    tags: ["8GB VRAM", "Compact", "PCIe 4.0"],
    specs: {
      pc_slot: "gpu",
      gpu_length_mm: 245,
      tdp_watts: 190,
      recommended_psu_watts: 550,
      vram: "8GB GDDR6",
      previous_price_aud: 629,
    },
  },
  {
    title: "CoreWave Test GPU — Titan X24 Flagship 24GB 358mm Graphics Card",
    handle: "cw-test-gpu-titan-24gb",
    categoryHandle: "gpus",
    collectionHandle: "new-arrivals",
    brand: "CoreWave Graphics (Test)",
    mpn: "CW-GPU-TTN24",
    warranty: "3-Year Local Dev Placeholder Warranty",
    description:
      "Flagship 24 GB GDDR6X workstation and 4K graphics card measuring 358 mm with 450 W TDP. Verify at least 360 mm chassis GPU clearance and pair with an 850 W+ 80+ Gold ATX 3.0 PSU. (Sandbox test SKU.)",
    imageFile: "corewave-gpu.svg",
    weight: 2150,
    options: [{ title: "Finish", values: ["Titanium"] }],
    variants: [
      {
        title: "Titanium",
        sku: "CW-GPU-TTN24-TI",
        mpn: "CW-GPU-TTN24-TI",
        options: { Finish: "Titanium" },
        audPrice: 2499,
        usdPrice: 1649,
        stockQuantity: 4,
      },
    ],
    tags: ["24GB VRAM", "358mm Length", "Flagship"],
    specs: {
      pc_slot: "gpu",
      gpu_length_mm: 358,
      tdp_watts: 450,
      recommended_psu_watts: 850,
      vram: "24GB GDDR6X",
    },
  },
  {
    title: "CoreWave Test Motherboard — B650M Pro Wi-Fi ATX/mATX",
    handle: "cw-test-mb-b650m-pro",
    categoryHandle: "motherboards",
    collectionHandle: "build-essentials",
    brand: "CoreWave Boards (Test)",
    mpn: "CW-MB-B650M-WF",
    warranty: "3-Year Local Dev Placeholder Warranty",
    description:
      "AM5 DDR5 motherboard with dual PCIe 4.0 M.2 heatsinks, 2.5 GbE LAN, and integrated Wi-Fi 6E, available in Micro-ATX and full ATX form factors. (Sandbox test SKU.)",
    imageFile: "corewave-motherboard.svg",
    weight: 1120,
    options: [{ title: "Form Factor", values: ["Micro-ATX", "ATX"] }],
    variants: [
      {
        title: "Micro-ATX",
        sku: "CW-MB-B650M",
        mpn: "CW-MB-B650M-WF",
        options: { "Form Factor": "Micro-ATX" },
        audPrice: 289,
        usdPrice: 189,
        stockQuantity: 18,
        specs: {
          form_factor: "Micro-ATX",
        },
      },
      {
        title: "ATX",
        sku: "CW-MB-B650-ATX",
        mpn: "CW-MB-B650-ATX",
        options: { "Form Factor": "ATX" },
        audPrice: 349,
        usdPrice: 229,
        stockQuantity: 11,
        specs: {
          form_factor: "ATX",
        },
      },
    ],
    tags: ["AM5", "DDR5", "Wi-Fi 6E"],
    specs: {
      pc_slot: "motherboard",
      socket: "AM5",
      memory_type: "DDR5",
      form_factor: "Micro-ATX",
      wattage_draw: 60,
    },
  },
  {
    title: "CoreWave Test Motherboard — Z790 Core Pro LGA1700 DDR4 ATX",
    handle: "cw-test-mb-z790-ddr4-pro",
    categoryHandle: "motherboards",
    collectionHandle: "combo-deals",
    brand: "CoreWave Boards (Test)",
    mpn: "CW-MB-Z790-D4",
    warranty: "3-Year Local Dev Placeholder Warranty",
    description:
      "LGA1700 ATX motherboard built for DDR4 desktop memory kits with robust VRM cooling and multiple M.2 NVMe expansion slots. (Sandbox test SKU.)",
    imageFile: "corewave-motherboard.svg",
    weight: 1280,
    options: [{ title: "Form Factor", values: ["ATX"] }],
    variants: [
      {
        title: "ATX",
        sku: "CW-MB-Z790-D4",
        mpn: "CW-MB-Z790-D4",
        options: { "Form Factor": "ATX" },
        audPrice: 319,
        usdPrice: 209,
        stockQuantity: 14,
      },
    ],
    tags: ["LGA1700", "DDR4", "ATX"],
    specs: {
      pc_slot: "motherboard",
      socket: "LGA1700",
      memory_type: "DDR4",
      form_factor: "ATX",
      wattage_draw: 70,
    },
  },
  {
    title: "CoreWave Test RAM — 32GB (2x16GB) DDR5-6000 CL30 Kit",
    handle: "cw-test-ram-32gb-ddr5-6000",
    categoryHandle: "ram",
    collectionHandle: "build-essentials",
    brand: "CoreWave Memory (Test)",
    mpn: "CW-RAM-32D5-6000",
    warranty: "Lifetime Local Dev Placeholder Warranty",
    description:
      "Low-latency DDR5-6000 CL30 dual-channel memory kit with pre-tuned EXPO and XMP profiles for AM5 and LGA1700 DDR5 motherboards. (Sandbox test SKU.)",
    imageFile: "corewave-ram.svg",
    weight: 140,
    options: [{ title: "Capacity", values: ["32GB (2x16GB)", "64GB (2x32GB)"] }],
    variants: [
      {
        title: "32GB (2x16GB)",
        sku: "CW-RAM-32D5",
        mpn: "CW-RAM-32D5-6000",
        options: { Capacity: "32GB (2x16GB)" },
        audPrice: 189,
        usdPrice: 125,
        stockQuantity: 36,
      },
      {
        title: "64GB (2x32GB)",
        sku: "CW-RAM-64D5",
        mpn: "CW-RAM-64D5-6000",
        options: { Capacity: "64GB (2x32GB)" },
        audPrice: 359,
        usdPrice: 235,
        stockQuantity: 9,
      },
    ],
    tags: ["DDR5", "EXPO", "XMP"],
    specs: {
      pc_slot: "ram",
      memory_type: "DDR5",
      wattage_draw: 15,
    },
  },
  {
    title: "CoreWave Test RAM — 32GB (2x16GB) DDR4-3600 CL18 Performance Kit",
    handle: "cw-test-ram-32gb-ddr4-3600",
    categoryHandle: "ram",
    collectionHandle: "specials",
    brand: "CoreWave Memory (Test)",
    mpn: "CW-RAM-32D4-3600",
    warranty: "Lifetime Local Dev Placeholder Warranty",
    description:
      "Matched 32 GB (2 x 16 GB) DDR4-3600 CL18 dual-channel memory kit with XMP profile support for DDR4 motherboards. (Sandbox test SKU.)",
    imageFile: "corewave-ram.svg",
    weight: 130,
    options: [{ title: "Capacity", values: ["32GB (2x16GB)"] }],
    variants: [
      {
        title: "32GB (2x16GB)",
        sku: "CW-RAM-32D4",
        mpn: "CW-RAM-32D4-3600",
        options: { Capacity: "32GB (2x16GB)" },
        audPrice: 119,
        usdPrice: 79,
        stockQuantity: 28,
      },
    ],
    tags: ["DDR4", "XMP"],
    specs: {
      pc_slot: "ram",
      memory_type: "DDR4",
      wattage_draw: 12,
      previous_price_aud: 149,
    },
  },
  {
    title: "CoreWave Test SSD — Velocity Pro PCIe 4.0 NVMe M.2",
    handle: "cw-test-ssd-velocity-nvme",
    categoryHandle: "ssds",
    collectionHandle: "build-essentials",
    brand: "CoreWave Storage (Test)",
    mpn: "CW-SSD-VP4",
    warranty: "5-Year Local Dev Placeholder Warranty",
    description:
      "PCIe Gen4 x4 M.2 2280 NVMe solid-state drive delivering up to 7,400 MB/s sequential reads for OS boot volumes, game libraries, and 4K scratch discs. (Sandbox test SKU.)",
    imageFile: "corewave-ssd.svg",
    weight: 45,
    options: [{ title: "Capacity", values: ["1TB", "2TB"] }],
    variants: [
      {
        title: "1TB",
        sku: "CW-SSD-VP4-1TB",
        mpn: "CW-SSD-VP4-1TB",
        options: { Capacity: "1TB" },
        audPrice: 139,
        usdPrice: 89,
        stockQuantity: 42,
      },
      {
        title: "2TB",
        sku: "CW-SSD-VP4-2TB",
        mpn: "CW-SSD-VP4-2TB",
        options: { Capacity: "2TB" },
        audPrice: 239,
        usdPrice: 155,
        stockQuantity: 28,
      },
    ],
    tags: ["NVMe", "PCIe 4.0", "M.2 2280"],
    specs: {
      pc_slot: "storage",
      storage_interface: "M.2 NVMe PCIe 4.0",
      wattage_draw: 8,
    },
  },
  {
    title: "CoreWave Test HDD — VaultNAS 8TB 7200RPM CMR Drive",
    handle: "cw-test-hdd-vaultnas-8tb",
    categoryHandle: "hdds",
    collectionHandle: "bundles",
    brand: "CoreWave Storage (Test)",
    mpn: "CW-HDD-VNAS8",
    warranty: "3-Year Local Dev Placeholder Warranty",
    description:
      "3.5-inch 7,200 RPM Conventional Magnetic Recording (CMR) hard drive designed for continuous 24/7 multi-bay NAS arrays and local backup pools. (Sandbox test SKU.)",
    imageFile: "corewave-hdd.svg",
    weight: 720,
    options: [{ title: "Capacity", values: ["8TB", "12TB"] }],
    variants: [
      {
        title: "8TB",
        sku: "CW-HDD-VNAS-8TB",
        mpn: "CW-HDD-VNAS8",
        options: { Capacity: "8TB" },
        audPrice: 319,
        usdPrice: 209,
        stockQuantity: 16,
      },
      {
        title: "12TB",
        sku: "CW-HDD-VNAS-12TB",
        mpn: "CW-HDD-VNAS12",
        options: { Capacity: "12TB" },
        audPrice: 449,
        usdPrice: 295,
        stockQuantity: 0, // Out-of-stock test variant for Click & Collect and stock badge tests
        allowBackorder: false,
      },
    ],
    tags: ["NAS", "CMR", "3.5-inch"],
    specs: {
      pc_slot: "storage",
      storage_interface: "SATA 3.5-inch",
      wattage_draw: 10,
    },
  },
  {
    title: "CoreWave Test Gaming PC — Horizon 1440p Ready Tower",
    handle: "cw-test-pc-horizon-1440p",
    categoryHandle: "gaming-pcs",
    collectionHandle: "featured",
    brand: "CoreWave Systems (Test)",
    mpn: "CW-SYS-HORIZON1",
    warranty: "2-Year Return-to-Base Local Dev Placeholder Warranty",
    description:
      "Sydney workshop-assembled mid-tower gaming desktop configured with 32 GB DDR5 and 2 TB PCIe 4.0 NVMe storage, verified through our 6-point QC checklist before dispatch. (Sandbox test SKU.)",
    imageFile: "corewave-gaming-pc.svg",
    weight: 12500,
    options: [{ title: "Configuration", values: ["32GB / 2TB"] }],
    variants: [
      {
        title: "32GB / 2TB",
        sku: "CW-PC-HRZ-01",
        mpn: "CW-SYS-HORIZON1",
        options: { Configuration: "32GB / 2TB" },
        audPrice: 2499,
        usdPrice: 1649,
        stockQuantity: 6,
      },
    ],
    tags: ["Prebuilt", "Gaming PC", "Featured"],
  },
  {
    title: "CoreWave Test Laptop — StudioBook 16 OLED Workstation",
    handle: "cw-test-laptop-studiobook-16",
    categoryHandle: "laptops",
    collectionHandle: "featured",
    brand: "CoreWave Mobile (Test)",
    mpn: "CW-LTP-SB16-OLED",
    warranty: "2-Year Local Dev Placeholder Warranty",
    description:
      "16-inch 3K colour-calibrated OLED workstation notebook tailored for CAD, video grading, and Australian business deployments in 32 GB or 64 GB configurations. (Sandbox test SKU.)",
    imageFile: "corewave-laptop.svg",
    weight: 1850,
    options: [{ title: "Spec", values: ["32GB / 1TB", "64GB / 2TB"] }],
    variants: [
      {
        title: "32GB / 1TB",
        sku: "CW-LTP-SB16-1T",
        mpn: "CW-LTP-SB16-1T",
        options: { Spec: "32GB / 1TB" },
        audPrice: 2299,
        usdPrice: 1499,
        stockQuantity: 12,
      },
      {
        title: "64GB / 2TB",
        sku: "CW-LTP-SB16-2T",
        mpn: "CW-LTP-SB16-2T",
        options: { Spec: "64GB / 2TB" },
        audPrice: 2899,
        usdPrice: 1899,
        stockQuantity: 5,
      },
    ],
    tags: ["OLED", "Workstation", "Laptop"],
  },
  {
    title: 'CoreWave Test Monitor — 34" QD-OLED 175Hz Ultrawide Display',
    handle: "cw-test-monitor-34-qdoled",
    categoryHandle: "monitors",
    collectionHandle: "featured",
    brand: "CoreWave Displays (Test)",
    mpn: "CW-MON-34QDOLED",
    warranty: "3-Year Local Dev Placeholder Warranty",
    description:
      "34-inch curved 3440 x 1440 QD-OLED ultrawide monitor rated at 175 Hz with rapid pixel response and wide DCI-P3 colour gamut for gaming and colour-critical desks. (Sandbox test SKU.)",
    imageFile: "corewave-monitor.svg",
    weight: 8900,
    options: [
      {
        title: "Finish",
        values: ["Graphite Black", "Silver", "ProView 32 Supplier Direct"],
      },
    ],
    variants: [
      {
        title: "Graphite Black",
        sku: "CW-MON-34QD-BK",
        mpn: "CW-MON-34QD-BK",
        options: { Finish: "Graphite Black" },
        audPrice: 1199,
        usdPrice: 779,
        stockQuantity: 11,
      },
      {
        title: "Silver",
        sku: "CW-MON-34QD-SL",
        mpn: "CW-MON-34QD-SL",
        options: { Finish: "Silver" },
        audPrice: 1199,
        usdPrice: 779,
        stockQuantity: 0, // Stocked at Melbourne Partner Hub (IN_STOCK_AT_PARTNER)
      },
      {
        title: "ProView 32 Supplier Direct",
        sku: "CW-MON-PV32-SUP",
        mpn: "CW-MON-PV32-SUP",
        options: { Finish: "ProView 32 Supplier Direct" },
        audPrice: 1499,
        usdPrice: 979,
        stockQuantity: 0, // 0 local -> SUPPLIER_CONFIRMED via Synnex Dev Stub (ETA 4d + 1d hub)
        allowBackorder: false,
      },
    ],
    tags: ["QD-OLED", "175Hz", "Ultrawide"],
  },
  {
    title: "CoreWave Test Cooling — Glacier 360mm ARGB AIO Liquid Cooler",
    handle: "cw-test-cooling-glacier-360",
    categoryHandle: "cooling",
    collectionHandle: "build-essentials",
    brand: "CoreWave Thermal (Test)",
    mpn: "CW-CLR-GL360",
    warranty: "5-Year Local Dev Placeholder Warranty",
    description:
      "Closed-loop AIO CPU liquid cooler available in 240 mm and 360 mm radiator sizes with AM5, LGA1700, and LGA1851 mounting hardware included. (Sandbox test SKU.)",
    imageFile: "corewave-cooling.svg",
    weight: 1620,
    options: [{ title: "Size", values: ["360mm", "240mm"] }],
    variants: [
      {
        title: "360mm",
        sku: "CW-CLR-GL360",
        mpn: "CW-CLR-GL360",
        options: { Size: "360mm" },
        audPrice: 199,
        usdPrice: 129,
        stockQuantity: 19,
        specs: {
          radiator_size_mm: 360,
        },
      },
      {
        title: "240mm",
        sku: "CW-CLR-GL240",
        mpn: "CW-CLR-GL240",
        options: { Size: "240mm" },
        audPrice: 149,
        usdPrice: 99,
        stockQuantity: 22,
        specs: {
          radiator_size_mm: 240,
        },
      },
    ],
    tags: ["AIO", "360mm", "Liquid Cooling"],
    specs: {
      pc_slot: "cooler",
      cooler_type: "AIO",
      cooler_height_mm: 55,
      radiator_size_mm: 360,
      supported_sockets: ["AM5", "LGA1700", "LGA1851"],
      wattage_draw: 18,
    },
  },
  {
    title: "CoreWave Test Cooling — Alpine Pro 162mm Dual-Tower Air Cooler",
    handle: "cw-test-cooling-alpine-tower",
    categoryHandle: "cooling",
    collectionHandle: "open-box",
    brand: "CoreWave Thermal (Test)",
    mpn: "CW-CLR-ALP162",
    warranty: "5-Year Local Dev Placeholder Warranty",
    description:
      "162 mm dual-tower CPU air cooler in anodised black engineered for sustained multi-core loads. Confirm at least 162 mm chassis CPU cooler clearance before ordering. (Sandbox test SKU.)",
    imageFile: "corewave-cooling.svg",
    weight: 1050,
    options: [{ title: "Edition", values: ["Anodised Black"] }],
    variants: [
      {
        title: "Anodised Black",
        sku: "CW-CLR-ALP162-BK",
        mpn: "CW-CLR-ALP162-BK",
        options: { Edition: "Anodised Black" },
        audPrice: 99,
        usdPrice: 65,
        stockQuantity: 24,
      },
    ],
    tags: ["Air Cooler", "162mm Height", "AM5 / LGA1700"],
    specs: {
      pc_slot: "cooler",
      cooler_type: "Air",
      cooler_height_mm: 162,
      supported_sockets: ["AM5", "LGA1700"],
      wattage_draw: 6,
    },
  },
  {
    title: "CoreWave Test Case — Airflow Mesh Mid-Tower ATX Chassis",
    handle: "cw-test-case-airflow-mid",
    categoryHandle: "cases",
    collectionHandle: "build-essentials",
    brand: "CoreWave Chassis (Test)",
    mpn: "CW-CAS-AFM-ATX",
    warranty: "2-Year Local Dev Placeholder Warranty",
    description:
      "High-airflow perforated mesh ATX mid-tower chassis with tempered glass side panel, 380 mm GPU clearance, 175 mm cooler height, and 360 mm top/front radiator support. (Sandbox test SKU.)",
    imageFile: "corewave-case.svg",
    weight: 7400,
    options: [{ title: "Colour", values: ["Black", "White"] }],
    variants: [
      {
        title: "Black",
        sku: "CW-CAS-AFM-BK",
        mpn: "CW-CAS-AFM-BK",
        options: { Colour: "Black" },
        audPrice: 159,
        usdPrice: 105,
        stockQuantity: 20,
      },
      {
        title: "White",
        sku: "CW-CAS-AFM-WH",
        mpn: "CW-CAS-AFM-WH",
        options: { Colour: "White" },
        audPrice: 169,
        usdPrice: 112,
        stockQuantity: 15,
      },
    ],
    tags: ["ATX", "Tempered Glass", "Airflow"],
    specs: {
      pc_slot: "case",
      supported_form_factors: ["ATX", "Micro-ATX", "Mini-ITX"],
      max_gpu_length_mm: 380,
      max_cooler_height_mm: 175,
      max_radiator_mm: 360,
    },
  },
  {
    title: "CoreWave Test Case — Cube SFF Compact Micro-ATX Chassis",
    handle: "cw-test-case-compact-matx",
    categoryHandle: "cases",
    collectionHandle: "refurbished",
    brand: "CoreWave Chassis (Test)",
    mpn: "CW-CAS-SFF-MATX",
    warranty: "2-Year Local Dev Placeholder Warranty",
    description:
      "Compact Micro-ATX enclosure offering 330 mm max GPU length, 155 mm max air cooler height, and 240 mm radiator clearance for space-conscious Australian desks. (Sandbox test SKU.)",
    imageFile: "corewave-case.svg",
    weight: 5100,
    options: [{ title: "Colour", values: ["Charcoal"] }],
    variants: [
      {
        title: "Charcoal",
        sku: "CW-CAS-SFF-CH",
        mpn: "CW-CAS-SFF-CH",
        options: { Colour: "Charcoal" },
        audPrice: 129,
        usdPrice: 85,
        stockQuantity: 14,
      },
    ],
    tags: ["Micro-ATX", "Compact", "330mm Max GPU"],
    specs: {
      pc_slot: "case",
      supported_form_factors: ["Micro-ATX", "Mini-ITX"],
      max_gpu_length_mm: 330,
      max_cooler_height_mm: 155,
      max_radiator_mm: 240,
    },
  },
  {
    title: "CoreWave Test PSU — VoltCore 850W 80+ Gold ATX 3.0 Modular",
    handle: "cw-test-psu-voltcore-850w",
    categoryHandle: "power-supplies",
    collectionHandle: "build-essentials",
    brand: "CoreWave Power (Test)",
    mpn: "CW-PSU-VC850G",
    warranty: "7-Year Local Dev Placeholder Warranty",
    description:
      "Fully modular 80+ Gold ATX 3.0 power supply with native 12VHPWR PCIe 5.0 cabling and low-noise zero-RPM fan curve, available in 850 W and 1000 W ratings. (Sandbox test SKU.)",
    imageFile: "corewave-psu.svg",
    weight: 2150,
    options: [{ title: "Wattage", values: ["850W", "1000W"] }],
    variants: [
      {
        title: "850W",
        sku: "CW-PSU-VC850G",
        mpn: "CW-PSU-VC850G",
        options: { Wattage: "850W" },
        audPrice: 189,
        usdPrice: 125,
        stockQuantity: 25,
        specs: {
          psu_wattage: 850,
        },
      },
      {
        title: "1000W",
        sku: "CW-PSU-VC1000G",
        mpn: "CW-PSU-VC1000G",
        options: { Wattage: "1000W" },
        audPrice: 249,
        usdPrice: 165,
        stockQuantity: 12,
        specs: {
          psu_wattage: 1000,
        },
      },
    ],
    tags: ["ATX 3.0", "80+ Gold", "Modular"],
    specs: {
      pc_slot: "psu",
      psu_wattage: 850,
    },
  },
  {
    title: "CoreWave Test PSU — CorePower 550W 80+ Bronze Compact PSU",
    handle: "cw-test-psu-bronze-550w",
    categoryHandle: "power-supplies",
    collectionHandle: "clearance",
    brand: "CoreWave Power (Test)",
    mpn: "CW-PSU-CP550B",
    warranty: "5-Year Local Dev Placeholder Warranty",
    description:
      "Compact 550 W 80+ Bronze power supply suited to office desktops and mid-range single-GPU systems up to 190 W GPU TDP. (Sandbox test SKU.)",
    imageFile: "corewave-psu.svg",
    weight: 1650,
    options: [{ title: "Wattage", values: ["550W"] }],
    variants: [
      {
        title: "550W",
        sku: "CW-PSU-CP550B",
        mpn: "CW-PSU-CP550B",
        options: { Wattage: "550W" },
        audPrice: 89,
        usdPrice: 59,
        stockQuantity: 19,
        specs: {
          psu_wattage: 550,
        },
      },
    ],
    tags: ["550W", "80+ Bronze"],
    specs: {
      pc_slot: "psu",
      psu_wattage: 550,
    },
  },
  {
    title: "CoreWave Test Peripherals — Tactile Mechanical Keyboard & Mouse Kit",
    handle: "cw-test-peripherals-mech-kit",
    categoryHandle: "peripherals",
    collectionHandle: "combo-deals",
    brand: "CoreWave Gear (Test)",
    mpn: "CW-PER-MK80",
    warranty: "2-Year Local Dev Placeholder Warranty",
    description:
      "Low-latency wireless mechanical keyboard paired with an ultralight optical gaming mouse, offered with Linear Red or Tactile Brown switches. (Sandbox test SKU.)",
    imageFile: "corewave-peripherals.svg",
    weight: 1100,
    options: [{ title: "Switch", values: ["Linear Red", "Tactile Brown"] }],
    variants: [
      {
        title: "Linear Red",
        sku: "CW-PER-MK80-RD",
        mpn: "CW-PER-MK80-RD",
        options: { Switch: "Linear Red" },
        audPrice: 169,
        usdPrice: 109,
        stockQuantity: 30,
      },
      {
        title: "Tactile Brown",
        sku: "CW-PER-MK80-BR",
        mpn: "CW-PER-MK80-BR",
        options: { Switch: "Tactile Brown" },
        audPrice: 169,
        usdPrice: 109,
        stockQuantity: 18,
      },
    ],
    tags: ["Wireless", "Mechanical", "Peripherals"],
  },
  {
    title: "CoreWave Test Networking — Tri-Band Wi-Fi 7 2.5G Router",
    handle: "cw-test-networking-wifi7-router",
    categoryHandle: "networking",
    collectionHandle: "flash-deals",
    brand: "CoreWave Net (Test)",
    mpn: "CW-NET-BE9300",
    warranty: "3-Year Local Dev Placeholder Warranty",
    description:
      "Tri-band Wi-Fi 7 (BE9300) router featuring dual 2.5 GbE ports and 320 MHz channels for high-throughput Australian NBN FTTP and home studio networks. (Sandbox test SKU.)",
    imageFile: "corewave-networking.svg",
    weight: 950,
    options: [{ title: "Model", values: ["Single Router", "2-Pack Mesh"] }],
    variants: [
      {
        title: "Single Router",
        sku: "CW-NET-BE9300-1",
        mpn: "CW-NET-BE9300-1",
        options: { Model: "Single Router" },
        audPrice: 399,
        usdPrice: 259,
        stockQuantity: 17,
      },
      {
        title: "2-Pack Mesh",
        sku: "CW-NET-BE9300-2",
        mpn: "CW-NET-BE9300-2",
        options: { Model: "2-Pack Mesh" },
        audPrice: 699,
        usdPrice: 459,
        stockQuantity: 8,
      },
    ],
    tags: ["Wi-Fi 7", "2.5GbE", "Networking"],
    specs: {
      previous_price_aud: 469,
    },
  },
  {
    title: "CoreWave Test Export / Exempt Item — International Digital Diagnostic Voucher",
    handle: "cw-test-gst-exempt-diagnostic-voucher",
    categoryHandle: "peripherals",
    taxExempt: true,
    brand: "CoreWave Services (Test)",
    mpn: "CW-SVC-EXEMPT-01",
    warranty: "Digital Delivery Placeholder",
    description:
      "GST-Exempt digital diagnostic voucher mapped to CoreWave's 0% GST tax category to verify Australian tax-override calculations in checkout and GST reporting. (Sandbox test SKU.)",
    imageFile: "corewave-peripherals.svg",
    weight: 10,
    options: [{ title: "Tier", values: ["Standard Voucher"] }],
    variants: [
      {
        title: "Standard Voucher",
        sku: "CW-SVC-EXEMPT-01",
        mpn: "CW-SVC-EXEMPT-01",
        options: { Tier: "Standard Voucher" },
        audPrice: 100,
        usdPrice: 65,
        stockQuantity: 100,
        manageInventory: false,
      },
    ],
    tags: ["Tax-Exempt Test"],
  },
];
