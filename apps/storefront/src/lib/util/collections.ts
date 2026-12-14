export interface CollectionCampaignMeta {
  handle: string
  title: string
  badge: string
  headline: string
  description: string
  promoCodeBanner?: string
  hasCountdown?: boolean
  tone?: "cyan" | "amber" | "navy"
  metaTitle: string
  metaDescription: string
}

export const VOLTRA_COLLECTION_CAMPAIGNS: Record<
  string,
  CollectionCampaignMeta
> = {
  "flash-deals": {
    handle: "flash-deals",
    title: "Flash Deals",
    badge: "Limited-Time Flash Deals",
    headline: "High-Demand Hardware at Daily Flash Pricing",
    description:
      "Rotating GPUs, networking, and workstation upgrades priced in AUD Incl. 10% GST while campaign allocations last.",
    hasCountdown: true,
    tone: "amber",
    metaTitle: "Flash Deals | Australia",
    metaDescription:
      "Shop daily VOLTRA Flash Deals on graphics cards, networking hardware, and components in AUD (Incl. 10% GST).",
  },
  "combo-deals": {
    handle: "combo-deals",
    title: "Combo Deals",
    badge: "Matched Component Combos",
    headline: "Paired Motherboard & Peripheral Combo Value",
    description:
      "Curated hardware pairings built to save on workstation and gaming upgrades across Australia.",
    tone: "cyan",
    metaTitle: "Combo Deals | Australia",
    metaDescription:
      "Save on VOLTRA hardware combo deals across eligible components and peripherals in AUD.",
  },
  "open-box": {
    handle: "open-box",
    title: "Open Box Deals",
    badge: "Workshop-Inspected Open Box",
    headline: "Open Box Hardware Tested by Sydney Workshop Staff",
    description:
      "Packaging-opened items inspected in our Sydney warehouse for physical integrity and full functional reliability.",
    tone: "navy",
    metaTitle: "Open Box Hardware Deals | Australia",
    metaDescription:
      "Shop inspected Open Box computer parts, cooling, and hardware shipped from VOLTRA Sydney Warehouse.",
  },
  refurbished: {
    handle: "refurbished",
    title: "Refurbished Products",
    badge: "Tested & Graded Refurbished",
    headline: "Certified Refurbished Hardware & Chassis",
    description:
      "Tested pre-owned and factory-recertified hardware carrying transparent local grading and Australian warranty support.",
    tone: "navy",
    metaTitle: "Refurbished Hardware & Systems | Australia",
    metaDescription:
      "Shop tested refurbished PC hardware and chassis in AUD Incl. 10% GST at VOLTRA Australia.",
  },
  bundles: {
    handle: "bundles",
    title: "Bundle Deals",
    badge: "Multi-Part Bundles",
    headline: "High-Value Storage & System Hardware Bundles",
    description:
      "Bulk and multi-component upgrade kits engineered for NAS storage arrays, studios, and gaming builds.",
    tone: "cyan",
    metaTitle: "Hardware Bundle Deals | Australia",
    metaDescription:
      "Explore VOLTRA hardware bundle deals across storage drives, components, and workstation essentials.",
  },
  "new-arrivals": {
    handle: "new-arrivals",
    title: "New Arrivals",
    badge: "Just Landed in Sydney",
    headline: "Latest Hardware Releases & Flagship Silicon",
    description:
      "Newest GPUs, processors, and high-throughput desktop components stocked at VOLTRA Australia.",
    tone: "cyan",
    metaTitle: "New Hardware Arrivals | Australia",
    metaDescription:
      "Browse newly arrived desktop graphics cards, CPUs, and hardware in stock in Australia.",
  },
  specials: {
    handle: "specials",
    title: "Products on Special",
    badge: "Weekly Catalogue Specials",
    headline: "Curated Australian Hardware Specials",
    description:
      "Seasonal markdowns across DDR4/DDR5 memory kits, power supplies, and enthusiast PC components.",
    tone: "amber",
    metaTitle: "Products on Special | Australia",
    metaDescription:
      "Save on weekly VOLTRA hardware specials in AUD (Incl. 10% GST).",
  },
  clearance: {
    handle: "clearance",
    title: "Clearance",
    badge: "Final Warehouse Stock",
    headline: "End-of-Line Hardware Clearance",
    description:
      "Reduced run-out power supplies and components with limited remaining Sydney inventory.",
    tone: "amber",
    metaTitle: "Hardware Clearance Deals | Australia",
    metaDescription:
      "Final-stock VOLTRA hardware clearance offers priced in AUD Incl. 10% GST.",
  },
  featured: {
    handle: "featured",
    title: "Featured Hardware",
    badge: "VOLTRA Picks",
    headline: "Featured CPUs, GPUs, Gaming PCs & Displays",
    description:
      "Top-rated components, QD-OLED monitors, and preconfigured systems stocked at our Sydney warehouse.",
    tone: "navy",
    metaTitle: "Featured Hardware | Australia",
    metaDescription:
      "Browse featured CPUs, graphics cards, gaming PCs, laptops, and monitors at VOLTRA Australia.",
  },
  "build-essentials": {
    handle: "build-essentials",
    title: "Custom Build Essentials",
    badge: "PC Builder Verified",
    headline: "Core Components for Custom PC Builds",
    description:
      "Verified motherboards, DDR5 kits, NVMe drives, 360mm liquid coolers, airflow cases, and ATX 3.0 PSUs.",
    tone: "cyan",
    metaTitle: "Custom Build Essentials | Australia",
    metaDescription:
      "Shop verified motherboards, RAM, NVMe storage, cooling, cases, and PSUs for custom PC builds.",
  },
  "gaming-pcs": {
    handle: "gaming-pcs",
    title: "Prebuilt Gaming PCs",
    badge: "Sydney Workshop Built",
    headline: "Turnkey Prebuilt Gaming & Workstation Desktops",
    description:
      "Factory-assembled by Sydney technicians using genuine components with 6-point QC validation and Australian warranty.",
    tone: "navy",
    metaTitle: "Prebuilt Gaming PCs | Australia",
    metaDescription:
      "Shop Sydney workshop-assembled prebuilt gaming PCs with verified BOM components in AUD Incl. 10% GST.",
  },
}

export const DEAL_COLLECTION_HANDLES = [
  "flash-deals",
  "combo-deals",
  "specials",
  "clearance",
  "bundles",
  "open-box",
  "refurbished",
  "new-arrivals",
] as const

export function getCollectionCampaignMeta(
  handle: string,
  fallbackTitle?: string
): CollectionCampaignMeta {
  const known = VOLTRA_COLLECTION_CAMPAIGNS[handle]
  if (known) {
    return fallbackTitle ? { ...known, title: fallbackTitle } : known
  }

  const label = fallbackTitle || handle.replace(/-/g, " ")
  return {
    handle,
    title: label,
    badge: "VOLTRA Collection",
    headline: label,
    description: `${label} hardware range priced in AUD Incl. 10% GST with Sydney warehouse dispatch.`,
    tone: "navy",
    metaTitle: `${label} | Australia`,
    metaDescription: `${label} hardware collection at VOLTRA Australia.`,
  }
}
