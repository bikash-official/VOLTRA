import { MedusaContainer } from "@medusajs/framework";
import { ContainerRegistrationKeys } from "@medusajs/framework/utils";
import { CMS_MODULE } from "../modules/cms";
import { ContentPageStatus, ContentPageType } from "../modules/cms/models";
import CmsModuleService from "../modules/cms/service";
import { COMPARISON_MODULE } from "../modules/comparison";
import ComparisonModuleService from "../modules/comparison/service";
import { MARKETING_MODULE } from "../modules/marketing";
import { CouponRuleType, CouponScope, CouponStatus } from "../modules/marketing/models";
import MarketingModuleService from "../modules/marketing/service";
import { PREBUILT_MODULE } from "../modules/prebuilt";
import { PrebuiltCategory, PrebuiltStatus } from "../modules/prebuilt/models";
import PrebuiltModuleService from "../modules/prebuilt/service";
import { backfillBrandsWorkflow } from "../workflows/brand/workflows";
import { upsertCouponRuleWorkflow } from "../workflows/marketing/workflows";

export async function seedInitialPhase104e(
  container: MedusaContainer,
  collectionIdByHandle: Map<string, string>
): Promise<void> {
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER);
  const query = container.resolve(ContainerRegistrationKeys.QUERY);
  const cms: CmsModuleService = container.resolve(CMS_MODULE);
  const marketing: MarketingModuleService = container.resolve(MARKETING_MODULE);
  const comparison: ComparisonModuleService = container.resolve(COMPARISON_MODULE);
  const prebuilt: PrebuiltModuleService = container.resolve(PREBUILT_MODULE);

  // 1. Idempotent Brand backfill from existing product metadata.brand + brand->product links
  const { result: brandRes } = await backfillBrandsWorkflow(container).run({
    input: {},
  });
  logger.info(
    `[seed-10-4e] Brand module backfill: ${brandRes.brands_processed} brand(s) verified, ${brandRes.brands_created} created, ${brandRes.products_linked} product link(s) added.`
  );

  // 2. Real COMBO coupon (tied to combo-deals collection & native Medusa Promotion)
  const comboColId = collectionIdByHandle.get("combo-deals") ?? null;
  const [existingCombo] = await marketing.listCouponRules({ code: "COMBO" });
  await upsertCouponRuleWorkflow(container).run({
    input: {
      ...(existingCombo ? { id: existingCombo.id } : {}),
      code: "COMBO",
      description:
        existingCombo?.description ||
        "Combo Deals — Save 10% on matched Combo Deal hardware.",
      type: CouponRuleType.PERCENT,
      value: 10,
      scope: comboColId ? CouponScope.COLLECTION : CouponScope.ALL,
      scope_target_ids: comboColId ? [comboColId] : [],
      min_order_aud: 0,
      status: CouponStatus.ACTIVE,
    },
  });
  logger.info(
    `[seed-10-4e] ${existingCombo ? "Synchronized" : "Seeded"} coupon rule COMBO (10% OFF).`
  );

  // 3. Published Buying Guides (zero placeholder 'sample' text; /au/blog stays ready for editorial publishing)
  const guideSeeds = [
    {
      slug: "graphics-cards-buying-guide",
      title: "Graphics Cards (GPU) Buying Guide",
      category_label: "Graphics Cards",
      cta_href: "/categories/gpus",
      excerpt:
        "Compare VRAM capacities, display outputs, power connectors, and thermal footprint for 1080p, 1440p, and 4K Australian gaming rigs.",
      body: "## Choosing the Right GPU\n\nBalance VRAM capacity, physical chassis clearance, and PSU power headroom before selecting your graphics card.\n\n## CoreWave Sydney Workshop Standards\n\nEvery GPU installed in a CoreWave custom or prebuilt system is POST-verified and stress-tested under 15-minute thermal loads before dispatch.",
      highlights: [
        {
          label: "1080p High Refresh",
          detail: "Prioritise 8 GB–12 GB VRAM and compact dual-fan coolers suited to mATX and compact ATX chassis.",
        },
        {
          label: "1440p & 4K Creation",
          detail: "Target 12 GB–24 GB VRAM paired with an ATX 3.0/3.1 PSU leaving at least 20% thermal headroom.",
        },
        {
          label: "Sydney Workshop Tested",
          detail: "Verified BIOS output, PCIe seating, and full-load temperature benchmarks before dispatch.",
        },
      ],
    },
    {
      slug: "ddr5-vs-ddr4-memory-guide",
      title: "DDR5 vs DDR4 Memory Buying Guide",
      category_label: "Memory (RAM)",
      cta_href: "/categories/ram",
      excerpt:
        "Match memory generation, dual-channel kit capacity, and CAS timings cleanly with your CPU and motherboard chipset.",
      body: "## DDR5 vs DDR4 Platform Compatibility\n\nAM5 platforms exclusively support DDR5, whereas value AM4/LGA1700 DDR4 motherboards pair strictly with DDR4 DIMMs.",
      highlights: [
        {
          label: "32 GB Dual-Channel Sweet Spot",
          detail: "2x 16 GB dual-channel kits maximise memory controller efficiency for modern gaming and content workloads.",
        },
        {
          label: "EXPO / XMP Validation",
          detail: "CoreWave Workshop technicians verify rated memory profiles in BIOS during every assembly build.",
        },
      ],
    },
  ];

  for (const g of guideSeeds) {
    const [existingGuide] = await cms.listContentPages({ slug: g.slug });
    if (!existingGuide) {
      await cms.createContentPages({
        type: ContentPageType.GUIDE,
        title: g.title,
        slug: g.slug,
        excerpt: g.excerpt,
        body: g.body,
        author: "CoreWave Hardware Engineering",
        category_label: g.category_label,
        read_time: "4 min read",
        status: ContentPageStatus.PUBLISHED,
        published_at: new Date(),
        highlights: g.highlights as any,
        cta_href: g.cta_href,
        tags: [g.category_label] as any,
        featured: true,
        seo: {
          title: `${g.title} | CoreWave Commerce Australia`,
          description: g.excerpt,
        },
      });
    }
  }

  // 3b. Published Technical Blog Articles (en-AU engineering voice)
  const blogSeeds = [
    {
      slug: "gpu-length-and-radiator-clearance-checklist",
      title: "GPU Length, Radiator Offset & Airflow Clearance Checklist",
      category_label: "PC Building",
      cta_href: "/pc-builder",
      excerpt:
        "How to measure front-mounted 360 mm radiator thickness, 12V-2x6 cable bend radius, and GPU length in millimetres before ordering.",
      body: "## Account for Front Radiator Stack Depth\n\nA standard 360 mm radiator plus 25 mm fans consumes roughly 52 mm–58 mm of internal front clearance. Subtract that figure from your chassis's published maximum GPU length before selecting a 325 mm+ graphics card.\n\n## Optimise Cable Routing & Static Pressure\n\nLeave at least 30 mm between the GPU power header and tempered glass side panel so 12V-2x6 connectors seat cleanly without lateral strain. CoreWave's Custom PC Builder checks physical clearance automatically prior to checkout.",
      read_time: "4 min read",
    },
    {
      slug: "choosing-atx-3-psu-headroom-australia",
      title: "Sizing ATX 3.0 Power Supplies for Australian Summer Ambients",
      category_label: "Power & Thermal",
      cta_href: "/categories/power-supplies",
      excerpt:
        "Why targeting 20% wattage headroom above peak component TDP lowers acoustic output and handles transient GPU power excursions.",
      body: "## Transient Spikes & Continuous Load\n\nHigh-tier discrete GPUs can draw brief sub-millisecond spikes well above steady-state TDP. An ATX 3.0 80+ Gold unit sized with 20% headroom operates near its peak efficiency band (~50%–65% load) while keeping fan acoustics restrained in warmer Australian rooms.\n\n## Verified in Our Sydney Workshop\n\nEvery Custom PC Builder order checks combined CPU, GPU, motherboard, RAM, storage, and cooler wattage against PSU output before entering assembly.",
      read_time: "3 min read",
    },
  ];

  for (const post of blogSeeds) {
    const [existingPost] = await cms.listContentPages({ slug: post.slug });
    if (!existingPost) {
      await cms.createContentPages({
        type: ContentPageType.BLOG,
        title: post.title,
        slug: post.slug,
        excerpt: post.excerpt,
        body: post.body,
        author: "CoreWave Hardware Engineering",
        category_label: post.category_label,
        read_time: post.read_time,
        status: ContentPageStatus.PUBLISHED,
        published_at: new Date(),
        highlights: [] as any,
        cta_href: post.cta_href,
        tags: [post.category_label, "en-AU"] as any,
        featured: true,
        seo: {
          title: `${post.title} | CoreWave Commerce Australia`,
          description: post.excerpt,
        },
      });
    }
  }

  // 4. Default Admin-Managed Comparison Attributes
  const existingAttrs = await comparison.listComparableAttributes({});
  if (existingAttrs.length === 0) {
    const defaultAttrs = [
      { category_handle: null, label: "Brand", source_field: "metadata.brand", unit: null, sort_order: 1 },
      { category_handle: null, label: "MPN", source_field: "metadata.mpn", unit: null, sort_order: 2 },
      { category_handle: null, label: "Warranty", source_field: "metadata.warranty", unit: null, sort_order: 3 },
      { category_handle: null, label: "Condition", source_field: "metadata.condition", unit: null, sort_order: 4 },
      { category_handle: "cpus", label: "CPU Socket", source_field: "metadata.socket", unit: null, sort_order: 10 },
      { category_handle: "cpus", label: "TDP Draw", source_field: "metadata.tdp_watts", unit: "W", sort_order: 11 },
      { category_handle: "gpus", label: "GPU Length", source_field: "metadata.gpu_length_mm", unit: "mm", sort_order: 10 },
      { category_handle: "gpus", label: "TDP Draw", source_field: "metadata.tdp_watts", unit: "W", sort_order: 11 },
      { category_handle: "motherboards", label: "CPU Socket", source_field: "metadata.socket", unit: null, sort_order: 10 },
      { category_handle: "motherboards", label: "Memory Type", source_field: "metadata.memory_type", unit: null, sort_order: 11 },
      { category_handle: "ram", label: "Memory Type", source_field: "metadata.memory_type", unit: null, sort_order: 10 },
      { category_handle: "power-supplies", label: "PSU Wattage", source_field: "metadata.wattage", unit: "W", sort_order: 10 },
    ];
    for (const attr of defaultAttrs) {
      await comparison.createComparableAttributes({
        ...attr,
        category_id: null,
        enabled: true,
      });
    }
    logger.info(`[seed-10-4e] Seeded ${defaultAttrs.length} comparison attributes.`);
  }

  // 5. Draft Prebuilt Recipe ready for editing/publishing in /app/prebuilts
  const existingRecipes = await prebuilt.listPrebuiltRecipes({});
  if (existingRecipes.length === 0) {
    const { data: variants } = await query
      .graph({
        entity: "product_variant",
        fields: ["id", "sku", "product.categories.handle"],
      })
      .catch(() => ({ data: [] }));

    const pickByCat = (handle: string) =>
      (variants as any[]).find((v) =>
        (v.product?.categories ?? []).some((c: any) => c.handle === handle)
      );

    const bomCandidates = [
      { slot: "cpu", variant: pickByCat("cpus") },
      { slot: "motherboard", variant: pickByCat("motherboards") },
      { slot: "ram", variant: pickByCat("ram") },
      { slot: "gpu", variant: pickByCat("gpus") },
      { slot: "storage", variant: pickByCat("ssds") },
      { slot: "psu", variant: pickByCat("power-supplies") },
    ].filter((b) => Boolean(b.variant?.id));

    if (bomCandidates.length >= 2) {
      const recipe = await prebuilt.createPrebuiltRecipes({
        name: "CoreWave Horizon R7 Gaming System",
        handle: "corewave-horizon-r7-gaming-system",
        category: PrebuiltCategory.GAMING,
        description:
          "Workshop-built gaming desktop combining AM5 silicon, DDR5 memory, and Sydney QC stress testing.",
        hero_image:
          "https://images.unsplash.com/photo-1587202372775-e229f172b9d7?auto=format&fit=crop&w=900&q=80",
        base_price_aud: 2499,
        assembly_service_fee: 149,
        warranty_months: 36,
        status: PrebuiltStatus.DRAFT,
        product_id: null,
        variant_id: null,
      });
      for (const b of bomCandidates) {
        await prebuilt.createPrebuiltItems({
          recipe_id: recipe.id,
          product_variant_id: b.variant.id,
          slot: b.slot,
          qty: 1,
          required: true,
        });
      }
      logger.info(`[seed-10-4e] Seeded draft prebuilt recipe ${recipe.name}.`);
    }
  }
}
