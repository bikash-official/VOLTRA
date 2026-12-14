import {
  ContainerRegistrationKeys,
  MedusaError,
  Modules,
  ProductStatus,
} from "@medusajs/framework/utils";
import {
  createProductCategoriesWorkflow,
  createCollectionsWorkflow,
  createProductsWorkflow,
  updateProductsWorkflow,
} from "@medusajs/medusa/core-flows";
import {
  createStep,
  createWorkflow,
  StepResponse,
  WorkflowResponse,
} from "@medusajs/framework/workflows-sdk";
import { getAuditRequestContext } from "../../lib/audit-context";
import { AUDIT_MODULE } from "../../modules/audit";
import AuditModuleService from "../../modules/audit/service";
import { PREBUILT_MODULE } from "../../modules/prebuilt";
import {
  PrebuiltCategory,
  PrebuiltStatus,
} from "../../modules/prebuilt/models";
import PrebuiltModuleService from "../../modules/prebuilt/service";
import {
  computePrebuiltTotalPriceAud,
  slugifyPrebuiltHandle,
} from "../../utils/prebuilt-logic";

export interface UpsertPrebuiltRecipeInput {
  id?: string;
  name: string;
  handle?: string;
  category: PrebuiltCategory | "gaming" | "workstation" | "office";
  description?: string | null;
  hero_image?: string | null;
  base_price_aud: number;
  assembly_service_fee?: number;
  warranty_months?: number;
  status?: PrebuiltStatus | "draft" | "published";
  items: Array<{
    product_variant_id: string;
    slot?: string | null;
    qty: number;
    required?: boolean;
  }>;
}

const upsertPrebuiltRecipeStep = createStep(
  "upsert-prebuilt-recipe",
  async (input: UpsertPrebuiltRecipeInput, { container }) => {
    const prebuilt: PrebuiltModuleService = container.resolve(PREBUILT_MODULE);
    const auditService: AuditModuleService = container.resolve(AUDIT_MODULE);
    const reqCtx = getAuditRequestContext();

    const name = String(input.name || "").trim();
    if (!name) {
      throw new MedusaError(
        MedusaError.Types.INVALID_DATA,
        "Prebuilt recipe name is required."
      );
    }

    const validItems = (input.items ?? []).filter(
      (i) => i.product_variant_id && Number(i.qty) > 0
    );
    if (validItems.length === 0) {
      throw new MedusaError(
        MedusaError.Types.INVALID_DATA,
        "A prebuilt recipe must contain at least one BOM component variant."
      );
    }

    const handle = slugifyPrebuiltHandle(input.handle || name);
    const conflicts = await prebuilt.listPrebuiltRecipes({ handle });
    if (conflicts.some((r) => r.id !== input.id)) {
      throw new MedusaError(
        MedusaError.Types.DUPLICATE_ERROR,
        `Prebuilt handle "${handle}" is already in use.`
      );
    }

    const existing = input.id
      ? await prebuilt
          .retrievePrebuiltRecipe(input.id, { relations: ["items"] })
          .catch(() => null)
      : null;

    if (input.id && !existing) {
      throw new MedusaError(
        MedusaError.Types.NOT_FOUND,
        `Prebuilt recipe ${input.id} not found.`
      );
    }

    const payload = {
      name,
      handle,
      category: (input.category as PrebuiltCategory) || PrebuiltCategory.GAMING,
      description: input.description?.trim() || null,
      hero_image: input.hero_image?.trim() || null,
      base_price_aud: Math.max(0, Number(input.base_price_aud ?? 0)),
      assembly_service_fee: Math.max(0, Number(input.assembly_service_fee ?? 99)),
      warranty_months: Math.max(12, Number(input.warranty_months ?? 24)),
      status:
        (input.status as PrebuiltStatus) ??
        existing?.status ??
        PrebuiltStatus.DRAFT,
    };

    const saved = existing
      ? await prebuilt.updatePrebuiltRecipes({ id: existing.id, ...payload })
      : await prebuilt.createPrebuiltRecipes({
          ...payload,
          product_id: null,
          variant_id: null,
        });

    if (existing?.items?.length) {
      await prebuilt.deletePrebuiltItems(
        existing.items.map((item: any) => item.id)
      );
    }

    for (const item of validItems) {
      await prebuilt.createPrebuiltItems({
        recipe_id: saved.id,
        product_variant_id: item.product_variant_id,
        slot: item.slot?.trim() || "component",
        qty: Math.max(1, Math.round(Number(item.qty || 1))),
        required: item.required !== false,
      });
    }

    const full = await prebuilt.retrievePrebuiltRecipe(saved.id, {
      relations: ["items"],
    });

    await auditService.record({
      actor_id: reqCtx?.actorId || "staff",
      actor_email: reqCtx?.actorEmail || null,
      actor_role: reqCtx?.actorRole || "marketing_manager",
      action: existing ? "prebuilt.recipe.update" : "prebuilt.recipe.create",
      resource_type: "prebuilt_recipe",
      resource_id: saved.id,
      before: existing
        ? {
            name: existing.name,
            status: existing.status,
            base_price_aud: existing.base_price_aud,
          }
        : null,
      after: {
        name: full.name,
        handle: full.handle,
        category: full.category,
        status: full.status,
        base_price_aud: full.base_price_aud,
        assembly_service_fee: full.assembly_service_fee,
        item_count: validItems.length,
      },
      ip: reqCtx?.ip || null,
      user_agent: reqCtx?.userAgent || "prebuilt-workflow",
      request_id: reqCtx?.requestId
        ? `${reqCtx.requestId}:pbr:${saved.id}`
        : `pbr:${saved.id}:${Date.now()}`,
    });

    return new StepResponse(full);
  }
);

export const upsertPrebuiltRecipeWorkflow = createWorkflow(
  "upsert-prebuilt-recipe",
  (input: UpsertPrebuiltRecipeInput) =>
    new WorkflowResponse(upsertPrebuiltRecipeStep(input))
);

const publishPrebuiltRecipeStep = createStep(
  "publish-prebuilt-recipe",
  async (input: { id: string }, { container }) => {
    const query = container.resolve(ContainerRegistrationKeys.QUERY);
    const link = container.resolve(ContainerRegistrationKeys.LINK);
    const prebuilt: PrebuiltModuleService = container.resolve(PREBUILT_MODULE);
    const auditService: AuditModuleService = container.resolve(AUDIT_MODULE);
    const reqCtx = getAuditRequestContext();

    const recipe = await prebuilt
      .retrievePrebuiltRecipe(input.id, { relations: ["items"] })
      .catch(() => null);
    if (!recipe) {
      throw new MedusaError(
        MedusaError.Types.NOT_FOUND,
        `Prebuilt recipe ${input.id} not found.`
      );
    }

    if (!recipe.items || recipe.items.length === 0) {
      throw new MedusaError(
        MedusaError.Types.INVALID_DATA,
        "Cannot publish a prebuilt recipe with no BOM items."
      );
    }

    // Resolve collection "gaming-pcs" (create if missing)
    const { data: collections } = await query.graph({
      entity: "product_collection",
      fields: ["id", "handle"],
    });
    let gamingCollection = (collections as any[]).find(
      (c) => c.handle === "gaming-pcs"
    );
    if (!gamingCollection) {
      const { result } = await createCollectionsWorkflow(container).run({
        input: {
          collections: [{ title: "Custom & Prebuilt Gaming PCs", handle: "gaming-pcs" }],
        },
      });
      gamingCollection = result[0];
    }

    // Resolve category ("gaming-pcs" or fallback)
    const { data: categories } = await query.graph({
      entity: "product_category",
      fields: ["id", "handle"],
    });
    const catHandle =
      recipe.category === PrebuiltCategory.GAMING ? "gaming-pcs" : "gaming-pcs";
    let targetCategory = (categories as any[]).find((c) => c.handle === catHandle);
    if (!targetCategory) {
      const { result } = await createProductCategoriesWorkflow(container).run({
        input: {
          product_categories: [
            {
              name: "Gaming PCs",
              handle: "gaming-pcs",
              description: "Sydney workshop-built CoreWave prebuilt desktop systems.",
              is_active: true,
            },
          ],
        },
      });
      targetCategory = result[0];
    }

    const [{ data: shippingOptions }, { data: shippingProfiles }] = await Promise.all([
      query
        .graph({
          entity: "shipping_option",
          fields: ["id", "shipping_profile_id"],
        })
        .catch(() => ({ data: [] })),
      query.graph({
        entity: "shipping_profile",
        fields: ["id", "name", "type"],
      }),
    ]);
    const optionProfileId =
      ((shippingOptions ?? []) as any[]).find((o) => Boolean(o?.shipping_profile_id))
        ?.shipping_profile_id ?? null;
    const defaultProfile =
      (optionProfileId
        ? (shippingProfiles as any[]).find((s) => s.id === optionProfileId)
        : null) ??
      (shippingProfiles as any[]).find((s) =>
        String(s?.name || "").toLowerCase().includes("corewave")
      ) ??
      (shippingProfiles as any[]).find((s) => s.type === "default") ??
      shippingProfiles[0];

    const { data: salesChannels } = await query.graph({
      entity: "sales_channel",
      fields: ["id", "name"],
    });
    const defaultChannel = salesChannels[0];

    const { data: productTypes } = await query.graph({
      entity: "product_type",
      fields: ["id", "value"],
    });
    const stdType = (productTypes as any[]).find(
      (t) => t.value === "GST_STANDARD"
    );

    const totalAud = computePrebuiltTotalPriceAud(
      recipe.base_price_aud,
      recipe.assembly_service_fee
    );
    const totalUsd = Math.round(totalAud * 0.65);
    const imageUrl =
      recipe.hero_image ||
      "https://images.unsplash.com/photo-1587202372775-e229f172b9d7?auto=format&fit=crop&w=900&q=80";

    const sku = `CW-PBR-${recipe.handle
      .toUpperCase()
      .replace(/[^A-Z0-9]+/g, "-")
      .slice(0, 18)}`;

    let productId = recipe.product_id ?? null;
    let variantId = recipe.variant_id ?? null;

    if (!productId) {
      const { data: byHandle } = await query.graph({
        entity: "product",
        fields: ["id", "variants.id"],
        filters: { handle: `prebuilt-${recipe.handle}` },
      });
      if (byHandle?.[0]?.id) {
        productId = byHandle[0].id;
        variantId = byHandle[0].variants?.[0]?.id ?? null;
      }
    }

    if (productId) {
      await updateProductsWorkflow(container).run({
        input: {
          products: [
            {
              id: productId,
              title: recipe.name,
              description:
                recipe.description ||
                `Workshop-assembled ${recipe.category} PC built and QC-tested at CoreWave Sydney Hub.`,
              status: ProductStatus.PUBLISHED,
              ...(defaultProfile ? { shipping_profile_id: defaultProfile.id } : {}),
              collection_id: gamingCollection.id,
              ...(targetCategory ? { category_ids: [targetCategory.id] } : {}),
              thumbnail: imageUrl,
              metadata: {
                brand: "CoreWave Workshop",
                is_custom_pc_build: true,
                is_prebuilt: true,
                prebuilt_recipe_id: recipe.id,
                prebuilt_category: recipe.category,
                warranty_months: recipe.warranty_months,
                assembly_service_fee_aud: recipe.assembly_service_fee,
                tax_classification: "GST_STANDARD",
              },
            },
          ],
        },
      });
    } else {
      const { result: createdProducts } = await createProductsWorkflow(
        container
      ).run({
        input: {
          products: [
            {
              title: recipe.name,
              handle: `prebuilt-${recipe.handle}`,
              description:
                recipe.description ||
                `Workshop-assembled ${recipe.category} PC built and QC-tested at CoreWave Sydney Hub.`,
              weight: 12000,
              status: ProductStatus.PUBLISHED,
              ...(defaultProfile ? { shipping_profile_id: defaultProfile.id } : {}),
              ...(stdType ? { type_id: stdType.id } : {}),
              collection_id: gamingCollection.id,
              ...(targetCategory ? { category_ids: [targetCategory.id] } : {}),
              thumbnail: imageUrl,
              images: [{ url: imageUrl }],
              metadata: {
                brand: "CoreWave Workshop",
                is_custom_pc_build: true,
                is_prebuilt: true,
                prebuilt_recipe_id: recipe.id,
                prebuilt_category: recipe.category,
                warranty_months: recipe.warranty_months,
                assembly_service_fee_aud: recipe.assembly_service_fee,
                tax_classification: "GST_STANDARD",
              },
              options: [{ title: "Configuration", values: ["Standard Workshop Build"] }],
              variants: [
                {
                  title: "Standard Workshop Build",
                  sku,
                  options: { Configuration: "Standard Workshop Build" },
                  manage_inventory: false,
                  allow_backorder: false,
                  metadata: {
                    brand: "CoreWave Workshop",
                    is_prebuilt: true,
                    prebuilt_recipe_id: recipe.id,
                    warranty_months: recipe.warranty_months,
                  },
                  prices: [
                    { amount: totalAud, currency_code: "aud" },
                    { amount: totalUsd, currency_code: "usd" },
                  ],
                },
              ],
              ...(defaultChannel
                ? { sales_channels: [{ id: defaultChannel.id }] }
                : {}),
            },
          ],
        },
      });
      const createdProduct = createdProducts[0];
      productId = createdProduct.id;
      variantId = createdProduct.variants?.[0]?.id ?? null;

      await link
        .create({
          [PREBUILT_MODULE]: { prebuilt_recipe_id: recipe.id },
          [Modules.PRODUCT]: { product_id: productId },
        })
        .catch(() => null);
    }

    const updated = await prebuilt.updatePrebuiltRecipes({
      id: recipe.id,
      status: PrebuiltStatus.PUBLISHED,
      product_id: productId,
      variant_id: variantId,
    });

    await auditService.record({
      actor_id: reqCtx?.actorId || "staff",
      actor_email: reqCtx?.actorEmail || null,
      actor_role: reqCtx?.actorRole || "marketing_manager",
      action: "prebuilt.recipe.publish",
      resource_type: "prebuilt_recipe",
      resource_id: recipe.id,
      before: { status: recipe.status, product_id: recipe.product_id },
      after: {
        status: PrebuiltStatus.PUBLISHED,
        product_id: productId,
        variant_id: variantId,
        total_aud: totalAud,
      },
      ip: reqCtx?.ip || null,
      user_agent: reqCtx?.userAgent || "prebuilt-workflow",
      request_id: reqCtx?.requestId
        ? `${reqCtx.requestId}:pbr_pub:${recipe.id}`
        : `pbr_pub:${recipe.id}:${Date.now()}`,
    });

    const full = await prebuilt.retrievePrebuiltRecipe(updated.id, {
      relations: ["items"],
    });
    return new StepResponse(full);
  }
);

export const publishPrebuiltRecipeWorkflow = createWorkflow(
  "publish-prebuilt-recipe",
  (input: { id: string }) =>
    new WorkflowResponse(publishPrebuiltRecipeStep(input))
);

const deletePrebuiltRecipeStep = createStep(
  "delete-prebuilt-recipe",
  async (input: { id: string }, { container }) => {
    const prebuilt: PrebuiltModuleService = container.resolve(PREBUILT_MODULE);
    const link = container.resolve(ContainerRegistrationKeys.LINK);
    const auditService: AuditModuleService = container.resolve(AUDIT_MODULE);
    const reqCtx = getAuditRequestContext();

    const existing = await prebuilt
      .retrievePrebuiltRecipe(input.id, { relations: ["items"] })
      .catch(() => null);
    if (!existing) {
      throw new MedusaError(
        MedusaError.Types.NOT_FOUND,
        `Prebuilt recipe ${input.id} not found.`
      );
    }

    if (existing.product_id) {
      await link
        .dismiss({
          [PREBUILT_MODULE]: { prebuilt_recipe_id: existing.id },
          [Modules.PRODUCT]: { product_id: existing.product_id },
        })
        .catch(() => null);
    }

    if (existing.items?.length) {
      await prebuilt.deletePrebuiltItems(
        existing.items.map((item: any) => item.id)
      );
    }
    await prebuilt.deletePrebuiltRecipes([existing.id]);

    await auditService.record({
      actor_id: reqCtx?.actorId || "staff",
      actor_email: reqCtx?.actorEmail || null,
      actor_role: reqCtx?.actorRole || "marketing_manager",
      action: "prebuilt.recipe.delete",
      resource_type: "prebuilt_recipe",
      resource_id: existing.id,
      before: { name: existing.name, handle: existing.handle },
      after: null,
      ip: reqCtx?.ip || null,
      user_agent: reqCtx?.userAgent || "prebuilt-workflow",
      request_id: reqCtx?.requestId
        ? `${reqCtx.requestId}:pbr_del:${existing.id}`
        : `pbr_del:${existing.id}:${Date.now()}`,
    });

    return new StepResponse({ id: existing.id, deleted: true });
  }
);

export const deletePrebuiltRecipeWorkflow = createWorkflow(
  "delete-prebuilt-recipe",
  (input: { id: string }) =>
    new WorkflowResponse(deletePrebuiltRecipeStep(input))
);
