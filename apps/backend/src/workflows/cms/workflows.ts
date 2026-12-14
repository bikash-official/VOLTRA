import { ContainerRegistrationKeys, MedusaError } from "@medusajs/framework/utils";
import {
  createStep,
  createWorkflow,
  StepResponse,
  WorkflowResponse,
} from "@medusajs/framework/workflows-sdk";
import { getAuditRequestContext } from "../../lib/audit-context";
import { AUDIT_MODULE } from "../../modules/audit";
import AuditModuleService from "../../modules/audit/service";
import { CMS_MODULE } from "../../modules/cms";
import {
  ContentBlockKind,
  ContentPageStatus,
  ContentPageType,
} from "../../modules/cms/models";
import CmsModuleService from "../../modules/cms/service";
import {
  estimateReadTimeLabel,
  slugifyContentTitle,
} from "../../utils/cms-logic";

export interface UpsertContentPageInput {
  id?: string;
  type: ContentPageType | "blog" | "guide" | "page_block";
  title: string;
  slug?: string;
  excerpt?: string | null;
  body: string;
  hero_image_url?: string | null;
  author?: string | null;
  category_label?: string | null;
  read_time?: string | null;
  status: ContentPageStatus | "draft" | "scheduled" | "published";
  published_at?: string | Date | null;
  seo?: { title?: string | null; description?: string | null; og_image?: string | null } | null;
  tags?: string[] | null;
  highlights?: Array<{ label: string; detail: string }> | null;
  cta_href?: string | null;
  featured?: boolean;
}

export interface UpsertContentBlockInput {
  id?: string;
  name: string;
  key?: string;
  kind: ContentBlockKind | "promo_strip" | "editorial_callout" | "hero_callout" | "html_markdown";
  title: string;
  body?: string | null;
  config?: Record<string, unknown> | null;
}

function parseOptionalDate(val?: string | Date | null): Date | null {
  if (!val) return null;
  const d = val instanceof Date ? val : new Date(val);
  return Number.isNaN(d.getTime()) ? null : d;
}

const upsertContentPageStep = createStep(
  "upsert-content-page",
  async (input: UpsertContentPageInput, { container }) => {
    const cms: CmsModuleService = container.resolve(CMS_MODULE);
    const auditService: AuditModuleService = container.resolve(AUDIT_MODULE);
    const reqCtx = getAuditRequestContext();

    const title = String(input.title || "").trim();
    if (!title) {
      throw new MedusaError(
        MedusaError.Types.INVALID_DATA,
        "Content title is required."
      );
    }

    const baseSlug = slugifyContentTitle(input.slug || title);
    const matchesWithSlug = await cms.listContentPages({ slug: baseSlug });
    const conflict = matchesWithSlug.find((p) => p.id !== input.id);
    if (conflict) {
      throw new MedusaError(
        MedusaError.Types.DUPLICATE_ERROR,
        `Slug "${baseSlug}" is already in use.`
      );
    }

    const existing = input.id
      ? await cms.retrieveContentPage(input.id).catch(() => null)
      : null;

    if (input.id && !existing) {
      throw new MedusaError(
        MedusaError.Types.NOT_FOUND,
        `Content page ${input.id} not found.`
      );
    }

    const status = (input.status as ContentPageStatus) || ContentPageStatus.DRAFT;
    let publishedAt = parseOptionalDate(input.published_at);
    if (status === ContentPageStatus.PUBLISHED && !publishedAt) {
      publishedAt = existing?.published_at ? new Date(existing.published_at) : new Date();
    }

    const payload = {
      type: (input.type as ContentPageType) || ContentPageType.BLOG,
      title,
      slug: baseSlug,
      excerpt: input.excerpt?.trim() || null,
      body: input.body ?? "",
      hero_image_url: input.hero_image_url?.trim() || null,
      author: input.author?.trim() || "CoreWave Editorial Team",
      category_label: input.category_label?.trim() || null,
      read_time: input.read_time?.trim() || estimateReadTimeLabel(input.body),
      status,
      published_at: publishedAt,
      seo: (input.seo as any) ?? null,
      tags: (input.tags as any) ?? [],
      highlights: (input.highlights as any) ?? null,
      cta_href: input.cta_href?.trim() || null,
      featured: Boolean(input.featured),
    };

    const saved = existing
      ? await cms.updateContentPages({ id: existing.id, ...payload })
      : await cms.createContentPages(payload);

    await auditService.record({
      actor_id: reqCtx?.actorId || "staff",
      actor_email: reqCtx?.actorEmail || null,
      actor_role: reqCtx?.actorRole || "marketing_manager",
      action: existing ? "cms.content_page.update" : "cms.content_page.create",
      resource_type: "content_page",
      resource_id: saved.id,
      before: existing
        ? {
            title: existing.title,
            slug: existing.slug,
            status: existing.status,
            published_at: existing.published_at,
          }
        : null,
      after: {
        title: saved.title,
        slug: saved.slug,
        type: saved.type,
        status: saved.status,
        published_at: saved.published_at,
      },
      ip: reqCtx?.ip || null,
      user_agent: reqCtx?.userAgent || "cms-workflow",
      request_id: reqCtx?.requestId
        ? `${reqCtx.requestId}:cms:${saved.id}`
        : `cms:${saved.id}:${Date.now()}`,
    });

    return new StepResponse(saved);
  }
);

export const upsertContentPageWorkflow = createWorkflow(
  "upsert-content-page",
  (input: UpsertContentPageInput) =>
    new WorkflowResponse(upsertContentPageStep(input))
);

const deleteContentPageStep = createStep(
  "delete-content-page",
  async (input: { id: string }, { container }) => {
    const cms: CmsModuleService = container.resolve(CMS_MODULE);
    const auditService: AuditModuleService = container.resolve(AUDIT_MODULE);
    const reqCtx = getAuditRequestContext();

    const existing = await cms.retrieveContentPage(input.id).catch(() => null);
    if (!existing) {
      throw new MedusaError(
        MedusaError.Types.NOT_FOUND,
        `Content page ${input.id} not found.`
      );
    }

    await cms.deleteContentPages([existing.id]);

    await auditService.record({
      actor_id: reqCtx?.actorId || "staff",
      actor_email: reqCtx?.actorEmail || null,
      actor_role: reqCtx?.actorRole || "marketing_manager",
      action: "cms.content_page.delete",
      resource_type: "content_page",
      resource_id: existing.id,
      before: { title: existing.title, slug: existing.slug, status: existing.status },
      after: null,
      ip: reqCtx?.ip || null,
      user_agent: reqCtx?.userAgent || "cms-workflow",
      request_id: reqCtx?.requestId
        ? `${reqCtx.requestId}:cms_del:${existing.id}`
        : `cms_del:${existing.id}:${Date.now()}`,
    });

    return new StepResponse({ id: existing.id, deleted: true });
  }
);

export const deleteContentPageWorkflow = createWorkflow(
  "delete-content-page",
  (input: { id: string }) => new WorkflowResponse(deleteContentPageStep(input))
);

const upsertContentBlockStep = createStep(
  "upsert-content-block",
  async (input: UpsertContentBlockInput, { container }) => {
    const cms: CmsModuleService = container.resolve(CMS_MODULE);
    const auditService: AuditModuleService = container.resolve(AUDIT_MODULE);
    const reqCtx = getAuditRequestContext();

    const key = slugifyContentTitle(input.key || input.name);
    const conflicts = await cms.listContentBlocks({ key });
    if (conflicts.some((c) => c.id !== input.id)) {
      throw new MedusaError(
        MedusaError.Types.DUPLICATE_ERROR,
        `Content block key "${key}" already exists.`
      );
    }

    const existing = input.id
      ? await cms.retrieveContentBlock(input.id).catch(() => null)
      : null;

    const saved = existing
      ? await cms.updateContentBlocks({
          id: existing.id,
          name: input.name.trim(),
          key,
          kind: (input.kind as ContentBlockKind) || existing.kind,
          title: input.title.trim(),
          body: input.body ?? null,
          config: (input.config as any) ?? null,
        })
      : await cms.createContentBlocks({
          name: input.name.trim(),
          key,
          kind: (input.kind as ContentBlockKind) || ContentBlockKind.EDITORIAL_CALLOUT,
          title: input.title.trim(),
          body: input.body ?? null,
          config: (input.config as any) ?? null,
        });

    await auditService.record({
      actor_id: reqCtx?.actorId || "staff",
      actor_email: reqCtx?.actorEmail || null,
      actor_role: reqCtx?.actorRole || "marketing_manager",
      action: existing ? "cms.content_block.update" : "cms.content_block.create",
      resource_type: "content_block",
      resource_id: saved.id,
      before: existing ? { key: existing.key, title: existing.title } : null,
      after: { key: saved.key, title: saved.title, kind: saved.kind },
      ip: reqCtx?.ip || null,
      user_agent: reqCtx?.userAgent || "cms-workflow",
      request_id: reqCtx?.requestId
        ? `${reqCtx.requestId}:cbk:${saved.id}`
        : `cbk:${saved.id}:${Date.now()}`,
    });

    return new StepResponse(saved);
  }
);

export const upsertContentBlockWorkflow = createWorkflow(
  "upsert-content-block",
  (input: UpsertContentBlockInput) =>
    new WorkflowResponse(upsertContentBlockStep(input))
);

const deleteContentBlockStep = createStep(
  "delete-content-block",
  async (input: { id: string }, { container }) => {
    const cms: CmsModuleService = container.resolve(CMS_MODULE);
    const existing = await cms.retrieveContentBlock(input.id).catch(() => null);
    if (!existing) {
      throw new MedusaError(
        MedusaError.Types.NOT_FOUND,
        `Content block ${input.id} not found.`
      );
    }
    await cms.deleteContentBlocks([existing.id]);
    const logger = container.resolve(ContainerRegistrationKeys.LOGGER);
    logger.info(`[cms] Deleted content block ${existing.key}`);
    return new StepResponse({ id: existing.id, deleted: true });
  }
);

export const deleteContentBlockWorkflow = createWorkflow(
  "delete-content-block",
  (input: { id: string }) => new WorkflowResponse(deleteContentBlockStep(input))
);
