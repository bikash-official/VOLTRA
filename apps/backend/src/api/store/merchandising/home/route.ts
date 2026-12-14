import { MedusaRequest, MedusaResponse } from "@medusajs/framework";
import { ContainerRegistrationKeys } from "@medusajs/framework/utils";
import { MERCHANDISING_MODULE } from "../../../../modules/merchandising";
import MerchandisingModuleService from "../../../../modules/merchandising/service";
import {
  computeBundlePricing,
  computeEffectiveCampaignStatus,
  getActiveAnnouncements,
  orderActiveSections,
} from "../../../../utils/merchandising-helpers";

export async function GET(req: MedusaRequest, res: MedusaResponse) {
  const merchandisingService: MerchandisingModuleService =
    req.scope.resolve(MERCHANDISING_MODULE);
  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY);

  const now = new Date();
  const [rawSections, rawCampaigns, rawAnnouncements, rawBundles] =
    await Promise.all([
      merchandisingService.listHomepageSections({}, { order: { position: "ASC" } }),
      merchandisingService.listCampaigns({}, { order: { priority: "DESC" } }),
      merchandisingService.listAnnouncementSlides(
        {},
        { order: { position: "ASC" } }
      ),
      merchandisingService.listBundles(
        { enabled: true },
        { relations: ["items"] }
      ),
    ]);

  const sections = orderActiveSections(rawSections, now);
  const announcements = getActiveAnnouncements(rawAnnouncements, now);
  const activeCampaigns = rawCampaigns
    .map((c: any) => ({
      ...c,
      effective_status: computeEffectiveCampaignStatus(c, now),
    }))
    .filter((c: any) => c.effective_status === "active");

  // Resolve collection handles & titles for sections + campaigns
  const collectionIds = Array.from(
    new Set(
      [
        ...sections.map((s: any) => s.linked_collection_id),
        ...activeCampaigns.map((c: any) => c.collection_id),
      ].filter((id): id is string => typeof id === "string" && id.length > 0)
    )
  );

  const collectionMap = new Map<string, any>();
  if (collectionIds.length > 0) {
    const { data: cols } = await query.graph({
      entity: "product_collection",
      fields: ["id", "title", "handle"],
      filters: { id: collectionIds },
    });
    for (const c of cols ?? []) {
      collectionMap.set(c.id, c);
    }
  }

  // Resolve linked product summaries & bundle variant prices cleanly
  const bundleVariantIds = Array.from(
    new Set(
      rawBundles.flatMap((b: any) =>
        (b.items ?? []).map((it: any) => it.product_variant_id)
      )
    )
  ).filter((id): id is string => typeof id === "string" && id.length > 0);

  const variantMap = new Map<string, any>();
  if (bundleVariantIds.length > 0) {
    const { data: variants } = await query.graph({
      entity: "product_variant",
      fields: [
        "id",
        "title",
        "sku",
        "metadata",
        "product.id",
        "product.title",
        "product.handle",
        "product.thumbnail",
        "price_set.prices.amount",
        "price_set.prices.currency_code",
      ],
      filters: { id: bundleVariantIds },
    });
    for (const v of variants ?? []) {
      const prices = (v as any)?.price_set?.prices ?? [];
      const audPrice =
        prices.find((p: any) => String(p.currency_code).toLowerCase() === "aud") ??
        prices[0];
      variantMap.set(v.id, {
        id: v.id,
        title: v.title,
        sku: v.sku,
        metadata: v.metadata ?? null,
        product_id: v.product?.id ?? null,
        product_title: v.product?.title ?? v.title,
        product_handle: v.product?.handle ?? null,
        thumbnail: v.product?.thumbnail ?? null,
        unit_price: Number(audPrice?.amount ?? 0),
        currency_code: String(audPrice?.currency_code ?? "aud").toUpperCase(),
      });
    }
  }

  const resolvedSections = sections.map((sec: any) => ({
    ...sec,
    linked_collection: sec.linked_collection_id
      ? collectionMap.get(sec.linked_collection_id) ?? null
      : null,
  }));

  const resolvedCampaigns = activeCampaigns.map((cmp: any) => ({
    ...cmp,
    collection: cmp.collection_id
      ? collectionMap.get(cmp.collection_id) ?? null
      : null,
  }));

  const resolvedBundles = rawBundles.map((bundle: any) => {
    const items = (bundle.items ?? []).map((it: any) => {
      const v = variantMap.get(it.product_variant_id);
      return {
        id: it.id,
        product_variant_id: it.product_variant_id,
        qty: Number(it.qty || 1),
        variant: v ?? null,
      };
    });
    const pricing = computeBundlePricing({
      items: items.map((it: any) => ({
        unitPrice: it.variant?.unit_price ?? 0,
        qty: it.qty,
      })),
      mode: bundle.bundle_price_mode,
      bundlePrice: Number(bundle.bundle_price || 0),
    });
    return {
      ...bundle,
      items,
      pricing,
      currency_code: items[0]?.variant?.currency_code ?? "AUD",
    };
  });

  res.status(200).json({
    server_time: now.toISOString(),
    sections: resolvedSections,
    announcements,
    campaigns: resolvedCampaigns,
    bundles: resolvedBundles,
  });
}
