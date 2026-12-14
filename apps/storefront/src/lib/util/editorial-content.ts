export interface BlogPostSummary {
  slug: string
  title: string
  category: string
  publishedAt: string
  readTime: string
  excerpt: string
  sections: Array<{ heading: string; body: string }>
}

export interface BuyingGuideSummary {
  slug: string
  title: string
  categoryLabel: string
  categoryHref: string
  summary: string
  highlights: Array<{ label: string; detail: string }>
}

export interface FaqEntry {
  id: string
  category: string
  question: string
  answer: string
}

export interface CareerOpening {
  id: string
  title: string
  team: string
  location: string
  type: string
  summary: string
}

export const BLOG_POSTS: BlogPostSummary[] = [
  {
    slug: "how-to-check-gpu-and-case-clearance",
    title: "How to Check GPU Length & Case Clearance Before Buying",
    category: "Sample Article · PC Building",
    publishedAt: "2026-12-01",
    readTime: "4 min read",
    excerpt:
      "Modern tri-fan graphics cards frequently exceed 310 mm. Measure radiator offset, power-cable bend radius, and chassis clearance accurately before ordering.",
    sections: [
      {
        heading: "Measure Beyond Official Bracket Depth",
        body: "Front-mounted 240 mm or 360 mm radiators and 25 mm fans reduce internal GPU clearance by 50 mm to 58 mm. Compare exact GPU length in millimetres against your chassis specification sheet after subtracting front cooling depth, and leave at least 30 mm of side-panel width for 12V-2x6 power cable clearance.",
      },
      {
        heading: "Optimise Airflow & Automatic Rule Checks",
        body: "CoreWave's Custom PC Builder checks GPU length against chassis maximum clearance alongside motherboard socket, DDR4/DDR5 memory generation, and 20% PSU headroom before you place an order.",
      },
    ],
  },
  {
    slug: "ddr5-vs-ddr4-australian-workstation-builds",
    title: "DDR5 vs DDR4 for Gaming & Workstation Builds in 2026",
    category: "Sample Article · Memory",
    publishedAt: "2026-11-20",
    readTime: "5 min read",
    excerpt:
      "Match AM5 DDR5 platforms or value LGA1700 DDR4 kits to your memory bandwidth requirements, upgrade timeline, and total AUD budget.",
    sections: [
      {
        heading: "Memory Bandwidth & Dual-Channel Efficiency",
        body: "DDR5-6000 CL30 dual-channel kits pair directly with AM5 motherboards and PCIe 5.0 storage lanes for 1440p/4K gaming and heavy compilation workloads. For budget builds reusing LGA1700 DDR4 boards, DDR4-3600 CL18 still delivers predictable latency at lower AUD cost.",
      },
      {
        heading: "Workshop EXPO & XMP Validation",
        body: "Use CoreWave's Compare Hardware view or PC Builder wizard to filter kits matched to your motherboard memory generation. Every workshop-assembled PC has its rated EXPO or XMP profile enabled and verified in BIOS prior to dispatch.",
      },
    ],
  },
]

export const BUYING_GUIDES: BuyingGuideSummary[] = [
  {
    slug: "graphics-cards-buying-guide",
    title: "Graphics Cards (GPU) Buying Guide",
    categoryLabel: "Graphics Cards",
    categoryHref: "/categories/gpus",
    summary:
      "Compare VRAM capacities, display outputs, power connectors, and thermal footprint for 1080p, 1440p, and 4K Australian gaming rigs.",
    highlights: [
      {
        label: "1080p High Refresh",
        detail: "Prioritise 8 GB–12 GB VRAM and compact dual-fan shrouds that fit mATX and compact ATX towers.",
      },
      {
        label: "1440p & 4K Creation",
        detail: "Aim for 12 GB–24 GB VRAM alongside an ATX 3.0 / 3.1 PSU with at least 20% headroom above total build draw.",
      },
      {
        label: "Sydney Workshop Tested",
        detail: "Every Custom PC Build undergoes POST verification, PCIe seating check, and thermal load validation prior to dispatch.",
      },
    ],
  },
  {
    slug: "ddr4-ddr5-memory-guide",
    title: "DDR4 & DDR5 Memory Selection Guide",
    categoryLabel: "RAM & Memory",
    categoryHref: "/categories/ram",
    summary:
      "Match memory generation, capacity (16 GB vs 32 GB vs 64 GB), and XMP/EXPO profiles to your CPU and motherboard platform.",
    highlights: [
      {
        label: "Dual-Channel First",
        detail: "Install matched 2-DIMM kits in recommended motherboard slots to unlock full dual-channel bandwidth.",
      },
      {
        label: "XMP & EXPO Verification",
        detail: "CoreWave Workshop QC verifies total capacity and memory profile activation during assembly testing.",
      },
    ],
  },
  {
    slug: "psu-wattage-headroom-guide",
    title: "Power Supply (PSU) Wattage & Efficiency Guide",
    categoryLabel: "Power Supplies",
    categoryHref: "/categories/power-supplies",
    summary:
      "Calculate continuous system load, transient spike safety margins, and modular cabling requirements reliably.",
    highlights: [
      {
        label: "20% Headroom Target",
        detail: "Sizing a PSU 20% or more above estimated peak TDP keeps fan noise low and improves efficiency around 50% load.",
      },
      {
        label: "80 PLUS & Modularity",
        detail: "Fully modular units simplify cable management inside airflow-focused chassis and speed up workshop maintenance.",
      },
    ],
  },
]

export const FAQ_ITEMS: FaqEntry[] = [
  {
    id: "pricing-gst",
    category: "Pricing & Tax",
    question: "Do CoreWave AU prices include 10% GST?",
    answer:
      "Yes. Prices displayed on the CoreWave Australia (/au) storefront include 10% Australian GST where applicable. Backend tax lines on carts, quotes, and orders show the exact GST breakdown.",
  },
  {
    id: "dispatch-sydney",
    category: "Shipping & Click & Collect",
    question: "Where do CoreWave orders ship from and is Click & Collect available?",
    answer:
      "All local development fulfilment is configured for our Sydney Development Warehouse (Lidcombe NSW placeholder). Eligible carts can choose Standard Metro, Regional, Express, or Click & Collect at checkout.",
  },
  {
    id: "custom-pc-qc",
    category: "Custom PC Builder & QC",
    question: "How does CoreWave check Custom PC compatibility and quality?",
    answer:
      "Our Custom PC Builder verifies CPU socket, RAM generation, case clearance, and PSU wattage headroom before checkout. Placed builds trigger an Assembly Work Order tracked through serial logging and our 6-point Workshop QC checklist.",
  },
  {
    id: "b2b-quotes",
    category: "B2B & Corporate Procurement",
    question: "How do B2B accounts, spending limits, and Corporate Quotes work?",
    answer:
      "Registered corporate buyers can view company spending limits and approval workflows under My Account, request formal B2B quotes directly from their cart, and settle approved orders via Pay by Invoice in Local Dev Mode.",
  },
  {
    id: "warranty-acl",
    category: "Warranty & Returns",
    question: "Are CoreWave purchases covered under Australian Consumer Law?",
    answer:
      "Yes. All retail purchases carry guarantees under the Australian Consumer Law alongside manufacturer hardware warranties. Visit Warranty & ACL Rights or Returns & RMA Policy for full procedures.",
  },
]

export const CAREER_OPENINGS: CareerOpening[] = [
  {
    id: "pc-assembly-tech",
    title: "Workshop PC Assembly & QC Technician (Demo Posting)",
    team: "Sydney Operations & Assembly",
    location: "Lidcombe NSW (Local Dev Placeholder)",
    type: "Full-time · Onsite",
    summary:
      "Assemble custom gaming and workstation systems, log component serial numbers, and complete BIOS, memory, GPU, and thermal stress testing.",
  },
  {
    id: "b2b-account-specialist",
    title: "B2B Hardware Procurement Specialist (Demo Posting)",
    team: "CoreWave Business",
    location: "Sydney NSW · Hybrid",
    type: "Full-time",
    summary:
      "Support Australian schools, studios, and enterprise IT teams with bulk hardware quoting, lifecycle planning, and priority dispatch.",
  },
]

export function getBlogPostBySlug(slug: string): BlogPostSummary | undefined {
  return BLOG_POSTS.find((post) => post.slug === slug)
}

export function getBuyingGuideBySlug(slug: string): BuyingGuideSummary | undefined {
  return BUYING_GUIDES.find((guide) => guide.slug === slug)
}
