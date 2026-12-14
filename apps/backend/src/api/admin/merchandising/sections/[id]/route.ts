import { MedusaRequest, MedusaResponse } from "@medusajs/framework";
import { MedusaError } from "@medusajs/framework/utils";
import { MERCHANDISING_MODULE } from "../../../../../modules/merchandising";
import MerchandisingModuleService from "../../../../../modules/merchandising/service";
import { UpsertHomepageSectionInput } from "../../../../../workflows/merchandising/steps/merchandising-steps";
import {
  deleteHomepageSectionWorkflow,
  upsertHomepageSectionWorkflow,
} from "../../../../../workflows/merchandising/workflows";

async function updateSection(req: MedusaRequest, res: MedusaResponse) {
  const { id } = req.params;
  const merchandisingService: MerchandisingModuleService =
    req.scope.resolve(MERCHANDISING_MODULE);
  const existing = await merchandisingService
    .retrieveHomepageSection(id)
    .catch(() => null);
  if (!existing) {
    throw new MedusaError(
      MedusaError.Types.NOT_FOUND,
      "Homepage section not found."
    );
  }

  const patch = (req.validatedBody ??
    req.body) as Partial<UpsertHomepageSectionInput>;
  const { result } = await upsertHomepageSectionWorkflow(req.scope).run({
    input: {
      id,
      kind: (patch.kind ?? existing.kind) as any,
      title: patch.title ?? existing.title,
      subtitle: patch.subtitle !== undefined ? patch.subtitle : existing.subtitle,
      image_url:
        patch.image_url !== undefined ? patch.image_url : existing.image_url,
      cta_label:
        patch.cta_label !== undefined ? patch.cta_label : existing.cta_label,
      cta_href: patch.cta_href !== undefined ? patch.cta_href : existing.cta_href,
      position: patch.position !== undefined ? patch.position : existing.position,
      enabled: patch.enabled !== undefined ? patch.enabled : existing.enabled,
      starts_at: patch.starts_at !== undefined ? patch.starts_at : existing.starts_at,
      ends_at: patch.ends_at !== undefined ? patch.ends_at : existing.ends_at,
      config:
        patch.config !== undefined
          ? patch.config
          : (existing.config as Record<string, unknown> | null),
      linked_collection_id:
        patch.linked_collection_id !== undefined
          ? patch.linked_collection_id
          : existing.linked_collection_id,
      linked_product_ids:
        patch.linked_product_ids !== undefined
          ? patch.linked_product_ids
          : (existing.linked_product_ids as string[] | null),
    },
  });

  res.status(200).json({ section: result });
}

export async function POST(req: MedusaRequest, res: MedusaResponse) {
  return updateSection(req, res);
}

export async function PATCH(req: MedusaRequest, res: MedusaResponse) {
  return updateSection(req, res);
}

export async function DELETE(req: MedusaRequest, res: MedusaResponse) {
  const { id } = req.params;
  const { result } = await deleteHomepageSectionWorkflow(req.scope).run({
    input: { id },
  });
  res.status(200).json(result);
}
