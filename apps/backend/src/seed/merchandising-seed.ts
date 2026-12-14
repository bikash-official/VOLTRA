import { MedusaContainer } from "@medusajs/framework";
import { ContainerRegistrationKeys } from "@medusajs/framework/utils";
import { MERCHANDISING_MODULE } from "../modules/merchandising";
import {
  BundlePriceMode,
  CampaignStatus,
  CampaignType,
  HomepageSectionKind,
} from "../modules/merchandising/models";
import MerchandisingModuleService from "../modules/merchandising/service";
import {
  upsertAnnouncementWorkflow,
  upsertBundleWorkflow,
  upsertCampaignWorkflow,
  upsertHomepageSectionWorkflow,
} from "../workflows/merchandising/workflows";

export async function seedInitialMerchandising(
  container: MedusaContainer,
  collectionIdByHandle: Map<string, string>
) {
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER);
  const query = container.resolve(ContainerRegistrationKeys.QUERY);
  const merchandisingService: MerchandisingModuleService =
    container.resolve(MERCHANDISING_MODULE);

  // 1. Announcements
  const existingAnnouncements =
    await merchandisingService.listAnnouncementSlides({});
  if (existingAnnouncements.length === 0) {
    const defaultAnnouncements = [
      {
        message: "Free Standard Shipping* on eligible AU orders over $99",
        link_href: "/shipping",
        cta_label: "Shipping info",
        position: 0,
      },
      {
        message: "All retail prices displayed in AUD include 10% GST",
        link_href: "/deals",
        cta_label: "View deals",
        position: 1,
      },
      {
        message: "Fast dispatch & Click & Collect from our Sydney warehouse",
        link_href: "/store?stock=in_stock",
        cta_label: "Ready to ship",
        position: 2,
      },
      {
        message: "Purchasing for business or education? Request a corporate quote",
        link_href: "/business",
        cta_label: "B2B Portal",
        position: 3,
      },
    ];
    for (const slide of defaultAnnouncements) {
      await upsertAnnouncementWorkflow(container).run({
        input: { ...slide, enabled: true },
      });
    }
    logger.info("Seeded default CoreWave announcement slides.");
  }

  // 2. Homepage Sections (Hero Spotlight, Banners, Promo Row + Ordered Body Blocks)
  const existingSections = await merchandisingService.listHomepageSections({});
  if (existingSections.length === 0) {
    const flashId = collectionIdByHandle.get("flash-deals") ?? null;
    const newArrivalsId = collectionIdByHandle.get("new-arrivals") ?? null;

    const defaultSections = [
      {
        kind: HomepageSectionKind.HERO_SPOTLIGHT,
        title: "Custom Rig Configurator · Build & Verify Live",
        subtitle:
          "Pair AM5/LGA1700 CPUs, DDR5 kits, GPUs & 850W ATX 3.0 PSUs with real-time compatibility checks and workshop QC assembly.",
        cta_label: "Start PC Builder",
        cta_href: "/pc-builder",
        image_url:
          "https://images.unsplash.com/photo-1587202372775-e229f172b9d7?auto=format&fit=crop&w=1000&q=80",
        position: 0,
      },
      {
        kind: HomepageSectionKind.HERO_BANNER,
        title: "Sydney-Stocked Components & Custom Systems",
        subtitle:
          "AM5 and LGA1700 CPUs, 16 GB–24 GB GPUs, 175 Hz QD-OLED displays, and workshop-tested gaming towers dispatched across Australia.",
        cta_label: "Shop Active Deals",
        cta_href: "/deals",
        image_url:
          "https://images.unsplash.com/photo-1593640408182-31c70c8268f5?auto=format&fit=crop&w=1400&q=80",
        position: 1,
        config: { badge: "SYDNEY HUB · AUD INCL. 10% GST" },
      },
      {
        kind: HomepageSectionKind.HERO_BANNER,
        title: "Discrete Graphics & Tri-Band Wi-Fi 7 Markdowns",
        subtitle:
          "Verified AUD price drops across stocked graphics cards, DDR4/DDR5 kits, and networking gear — apply code COMBO on paired hardware.",
        cta_label: "View Flash Deals",
        cta_href: "/collections/flash-deals",
        image_url:
          "https://images.unsplash.com/photo-1591799264318-7e6ef8ddb7ea?auto=format&fit=crop&w=1400&q=80",
        position: 2,
        linked_collection_id: flashId,
        config: { badge: "LIMITED ALLOCATIONS · FLASH & COMBO DEALS" },
      },
      {
        kind: HomepageSectionKind.HERO_BANNER,
        title: "Build a Rule-Checked Custom PC Before Checkout",
        subtitle:
          "Live checks for CPU socket, DDR4/DDR5 memory generation, GPU length in millimetres, cooler height, and 20% PSU wattage headroom.",
        cta_label: "Open PC Builder",
        cta_href: "/pc-builder",
        image_url:
          "https://images.unsplash.com/photo-1591488320449-011701bb6704?auto=format&fit=crop&w=1400&q=80",
        position: 3,
        config: { badge: "8-STEP COMPATIBILITY ENGINE" },
      },
      {
        kind: HomepageSectionKind.PROMO_TILE,
        title: "Ready-to-Ship Gaming PCs",
        subtitle: "Assembled in Sydney with serial logging and 6-point QC sign-off",
        cta_href: "/categories/gaming-pcs",
        image_url:
          "https://images.unsplash.com/photo-1542751371-adc38448a05e?auto=format&fit=crop&w=900&q=80",
        position: 4,
        config: { eyebrow: "WORKSHOP SYSTEMS" },
      },
      {
        kind: HomepageSectionKind.PROMO_TILE,
        title: "High-Capacity NVMe SSDs & NAS",
        subtitle: "7,400 MB/s M.2 2280 drives & 8 TB–12 TB CMR arrays in AUD",
        cta_href: "/categories/ssds",
        image_url:
          "https://images.unsplash.com/photo-1597872200969-2b65d56bd16b?auto=format&fit=crop&w=900&q=80",
        position: 5,
        config: { eyebrow: "PCIE GEN4 NVME STORAGE" },
      },
      {
        kind: HomepageSectionKind.PROMO_TILE,
        title: "360mm AIO Coolers & ATX 3.0 PSUs",
        subtitle: "AM5/LGA1700 liquid cooling & modular 80+ Gold power supplies",
        cta_href: "/categories/cooling",
        image_url:
          "https://images.unsplash.com/photo-1563770660941-20978e870e26?auto=format&fit=crop&w=900&q=80",
        position: 6,
        config: { eyebrow: "THERMAL & POWER" },
      },
      // Ordered body blocks (positions 7..13)
      {
        kind: HomepageSectionKind.DEALS_TILE,
        title: "Trending Now",
        cta_label: "View Deals",
        cta_href: "/deals",
        position: 7,
        config: { block: "trending_now" },
      },
      {
        kind: HomepageSectionKind.PRODUCT_RAIL,
        title: "Recommended For You",
        subtitle: "Popular hardware selections stocked locally in Sydney",
        cta_href: "/store",
        position: 8,
        config: { block: "recommended_for_you" },
      },
      {
        kind: HomepageSectionKind.PRODUCT_RAIL,
        title: "Popular Categories",
        subtitle:
          "Drag, scroll, or pause on hover to explore Australian hardware ranges",
        position: 9,
        config: { block: "popular_categories" },
      },
      {
        kind: HomepageSectionKind.PRODUCT_RAIL,
        title: "New Arrivals",
        subtitle:
          "Latest desktop hardware, GPUs & custom build essentials in AUD",
        cta_href: "/collections/new-arrivals",
        linked_collection_id: newArrivalsId,
        position: 10,
        config: { block: "new_arrivals" },
      },
      {
        kind: HomepageSectionKind.PROMO_TILE,
        title: "Dual Featured Category Banners",
        position: 11,
        config: { block: "dual_promo_banners" },
      },
      {
        kind: HomepageSectionKind.BRAND_STRIP,
        title: "Featured Brand Store",
        subtitle: "Genuine hardware ranges indexed by brand metadata",
        position: 12,
        config: { block: "featured_brands" },
      },
      {
        kind: HomepageSectionKind.ABOUT_BLURB,
        title: "CoreWave Commerce",
        subtitle:
          "supplies desktop components, compatibility-checked custom PCs, high-refresh displays, and commercial B2B quotes across Australia — backed by Sydney warehouse fulfilment, 6-point workshop QC, and 10% GST-inclusive AUD pricing.",
        position: 13,
        config: { block: "about_blurb" },
      },
    ];

    for (const sec of defaultSections) {
      await upsertHomepageSectionWorkflow(container).run({
        input: { ...sec, enabled: true },
      });
    }
    logger.info("Seeded default CoreWave homepage sections.");
  }

  // 3. Sample Timed Campaign
  const existingCampaigns = await merchandisingService.listCampaigns({});
  if (existingCampaigns.length === 0) {
    const comboCollectionId = collectionIdByHandle.get("combo-deals") ?? null;
    const now = new Date();
    const nextWeek = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);

    await upsertCampaignWorkflow(container).run({
      input: {
        name: "CoreWave Combo Week",
        type: CampaignType.COMBO_DEAL,
        status: CampaignStatus.ACTIVE,
        starts_at: now.toISOString(),
        ends_at: nextWeek.toISOString(),
        priority: 20,
        badge_label: "COMBO DEAL",
        headline: "Save 10% on Paired Combo Hardware",
        subcopy:
          "Apply code COMBO at checkout on Combo Deals collection items in AUD.",
        cta_label: "Shop Combo Deals",
        cta_href: "/collections/combo-deals",
        promo_code: "COMBO",
        discount_rule: {
          type: "percent",
          value: 10,
        },
        collection_id: comboCollectionId,
      },
    });
    logger.info("Seeded sample CoreWave Combo campaign & COMBO promotion.");
  }

  // 4. Sample Hardware Bundle
  const existingBundles = await merchandisingService.listBundles({});
  if (existingBundles.length === 0) {
    const { data: variants } = await query.graph({
      entity: "product_variant",
      fields: ["id"],
    });
    const pickIds = (variants ?? []).slice(0, 2).map((v: any) => v.id);
    if (pickIds.length >= 2) {
      await upsertBundleWorkflow(container).run({
        input: {
          name: "CoreWave Essential Creator Duo",
          description:
            "Paired CPU + Motherboard enthusiast upgrade combo with 10% bundle discount.",
          bundle_price_mode: BundlePriceMode.PERCENT_OFF,
          bundle_price: 10,
          enabled: true,
          items: [
            { product_variant_id: pickIds[0], qty: 1 },
            { product_variant_id: pickIds[1], qty: 1 },
          ],
        },
      });
      logger.info("Seeded sample CoreWave hardware bundle.");
    }
  }
}
