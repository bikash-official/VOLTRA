import {
  ContainerRegistrationKeys,
  MedusaError,
  Modules,
} from "@medusajs/framework/utils";
import {
  createStep,
  createWorkflow,
  StepResponse,
  WorkflowResponse,
} from "@medusajs/framework/workflows-sdk";
import { getAuditRequestContext } from "../../lib/audit-context";
import { AUDIT_MODULE } from "../../modules/audit";
import AuditModuleService from "../../modules/audit/service";
import { BRAND_MODULE } from "../../modules/brand";
import BrandModuleService from "../../modules/brand/service";
import {
  buildBackfillBrandsFromProducts,
  slugifyBrandHandle,
} from "../../utils/brand-logic";

export interface UpsertBrandInput {
  id?: string;
  name: string;
  handle?: string;
  logo_url?: string | null;
  description?: string | null;
  featured?: boolean;
  sort_order?: number;
  seo?: {
    title?: string | null;
    description?: string | null;
    og_image?: string | null;
  } | null;
  product_ids?: string[];
}

const upsertBrandStep = createStep(
  "upsert-brand",
  async (input: UpsertBrandInput, { container }) => {
    const brandService: BrandModuleService = container.resolve(BRAND_MODULE);
    const link = container.resolve(ContainerRegistrationKeys.LINK);
    const query = container.resolve(ContainerRegistrationKeys.QUERY);
    const auditService: AuditModuleService = container.resolve(AUDIT_MODULE);
    const reqCtx = getAuditRequestContext();

    const name = String(input.name || "").trim();
    if (!name) {
      throw new MedusaError(
        MedusaError.Types.INVALID_DATA,
        "Brand name is required."
      );
    }

    const handle = slugifyBrandHandle(input.handle || name);
    const conflicts = await brandService.listBrands({ handle });
    if (conflicts.some((b) => b.id !== input.id)) {
      throw new MedusaError(
        MedusaError.Types.DUPLICATE_ERROR,
        `Brand handle "${handle}" already exists.`
      );
    }

    const existing = input.id
      ? await brandService.retrieveBrand(input.id).catch(() => null)
      : null;

    if (input.id && !existing) {
      throw new MedusaError(
        MedusaError.Types.NOT_FOUND,
        `Brand ${input.id} not found.`
      );
    }

    const payload = {
      name,
      handle,
      logo_url: input.logo_url?.trim() || null,
      description: input.description?.trim() || null,
      featured:
        input.featured !== undefined
          ? Boolean(input.featured)
          : existing?.featured ?? false,
      sort_order:
        input.sort_order !== undefined
          ? Number(input.sort_order)
          : existing?.sort_order ?? 100,
      seo: (input.seo as any) ?? existing?.seo ?? null,
    };

    const saved = existing
      ? await brandService.updateBrands({ id: existing.id, ...payload })
      : await brandService.createBrands(payload);

    if (Array.isArray(input.product_ids)) {
      const { data: linked } = await query.graph({
        entity: "corewave_brand",
        fields: ["id", "products.id"],
        filters: { id: saved.id },
      });
      const currentProductIds: string[] = (linked?.[0]?.products ?? [])
        .map((p: any) => p?.id)
        .filter(Boolean);
      const nextSet = new Set(input.product_ids.filter(Boolean));
      const currSet = new Set(currentProductIds);

      for (const oldPid of currentProductIds) {
        if (!nextSet.has(oldPid)) {
          await link
            .dismiss({
              [BRAND_MODULE]: { corewave_brand_id: saved.id },
              [Modules.PRODUCT]: { product_id: oldPid },
            })
            .catch(() => null);
        }
      }
      for (const newPid of Array.from(nextSet)) {
        if (!currSet.has(newPid)) {
          await link
            .create({
              [BRAND_MODULE]: { corewave_brand_id: saved.id },
              [Modules.PRODUCT]: { product_id: newPid },
            })
            .catch(() => null);
        }
      }
    }

    await auditService.record({
      actor_id: reqCtx?.actorId || "staff",
      actor_email: reqCtx?.actorEmail || null,
      actor_role: reqCtx?.actorRole || "marketing_manager",
      action: existing ? "brand.update" : "brand.create",
      resource_type: "brand",
      resource_id: saved.id,
      before: existing
        ? {
            name: existing.name,
            handle: existing.handle,
            logo_url: existing.logo_url,
            featured: existing.featured,
            sort_order: existing.sort_order,
          }
        : null,
      after: {
        name: saved.name,
        handle: saved.handle,
        logo_url: saved.logo_url,
        featured: saved.featured,
        sort_order: saved.sort_order,
      },
      ip: reqCtx?.ip || null,
      user_agent: reqCtx?.userAgent || "brand-workflow",
      request_id: reqCtx?.requestId
        ? `${reqCtx.requestId}:brd:${saved.id}`
        : `brd:${saved.id}:${Date.now()}`,
    });

    return new StepResponse(saved);
  }
);

export const upsertBrandWorkflow = createWorkflow(
  "upsert-brand",
  (input: UpsertBrandInput) => new WorkflowResponse(upsertBrandStep(input))
);

const deleteBrandStep = createStep(
  "delete-brand",
  async (input: { id: string }, { container }) => {
    const brandService: BrandModuleService = container.resolve(BRAND_MODULE);
    const link = container.resolve(ContainerRegistrationKeys.LINK);
    const query = container.resolve(ContainerRegistrationKeys.QUERY);
    const auditService: AuditModuleService = container.resolve(AUDIT_MODULE);
    const reqCtx = getAuditRequestContext();

    const existing = await brandService.retrieveBrand(input.id).catch(() => null);
    if (!existing) {
      throw new MedusaError(
        MedusaError.Types.NOT_FOUND,
        `Brand ${input.id} not found.`
      );
    }

    const { data: linked } = await query
      .graph({
        entity: "corewave_brand",
        fields: ["id", "products.id"],
        filters: { id: existing.id },
      })
      .catch(() => ({ data: [] }));

    for (const p of linked?.[0]?.products ?? []) {
      if (p?.id) {
        await link
          .dismiss({
            [BRAND_MODULE]: { corewave_brand_id: existing.id },
            [Modules.PRODUCT]: { product_id: p.id },
          })
          .catch(() => null);
      }
    }

    await brandService.deleteBrands([existing.id]);

    await auditService.record({
      actor_id: reqCtx?.actorId || "staff",
      actor_email: reqCtx?.actorEmail || null,
      actor_role: reqCtx?.actorRole || "marketing_manager",
      action: "brand.delete",
      resource_type: "brand",
      resource_id: existing.id,
      before: { name: existing.name, handle: existing.handle },
      after: null,
      ip: reqCtx?.ip || null,
      user_agent: reqCtx?.userAgent || "brand-workflow",
      request_id: reqCtx?.requestId
        ? `${reqCtx.requestId}:brd_del:${existing.id}`
        : `brd_del:${existing.id}:${Date.now()}`,
    });

    return new StepResponse({ id: existing.id, deleted: true });
  }
);

export const deleteBrandWorkflow = createWorkflow(
  "delete-brand",
  (input: { id: string }) => new WorkflowResponse(deleteBrandStep(input))
);

const backfillBrandsStep = createStep(
  "backfill-brands",
  async (_input: Record<string, never>, { container }) => {
    const query = container.resolve(ContainerRegistrationKeys.QUERY);
    const link = container.resolve(ContainerRegistrationKeys.LINK);
    const brandService: BrandModuleService = container.resolve(BRAND_MODULE);

    const { data: products } = await query.graph({
      entity: "product",
      fields: ["id", "metadata"],
    });

    const targets = buildBackfillBrandsFromProducts((products ?? []) as any[]);
    let createdCount = 0;
    let linkedCount = 0;

    for (const item of targets) {
      let [brand] = await brandService.listBrands({ handle: item.handle });
      if (!brand) {
        brand = await brandService.createBrands({
          name: item.name,
          handle: item.handle,
          logo_url: null,
          description: `${item.name} precision desktop & workstation hardware range.`,
          featured: item.featured,
          sort_order: item.sort_order,
          seo: {
            title: `${item.name} Hardware Store | CoreWave Commerce Australia`,
            description: `Shop authentic ${item.name} components in AUD (Incl. 10% GST).`,
          },
        });
        createdCount += 1;
      }

      const { data: existingLinks } = await query
        .graph({
          entity: "corewave_brand",
          fields: ["id", "products.id"],
          filters: { id: brand.id },
        })
        .catch(() => ({ data: [] }));
      const linkedSet = new Set<string>(
        (existingLinks?.[0]?.products ?? []).map((p: any) => p?.id).filter(Boolean)
      );

      for (const productId of item.product_ids) {
        if (!linkedSet.has(productId)) {
          await link
            .create({
              [BRAND_MODULE]: { corewave_brand_id: brand.id },
              [Modules.PRODUCT]: { product_id: productId },
            })
            .catch(() => null);
          linkedCount += 1;
        }
      }
    }

    return new StepResponse({
      brands_processed: targets.length,
      brands_created: createdCount,
      products_linked: linkedCount,
    });
  }
);

export const backfillBrandsWorkflow = createWorkflow(
  "backfill-brands",
  (input: Record<string, never> = {}) =>
    new WorkflowResponse(backfillBrandsStep(input))
);
