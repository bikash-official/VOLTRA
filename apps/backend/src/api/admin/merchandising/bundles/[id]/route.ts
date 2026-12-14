import { MedusaRequest, MedusaResponse } from "@medusajs/framework";
import { MedusaError } from "@medusajs/framework/utils";
import { MERCHANDISING_MODULE } from "../../../../../modules/merchandising";
import MerchandisingModuleService from "../../../../../modules/merchandising/service";
import { UpsertBundleInput } from "../../../../../workflows/merchandising/steps/merchandising-steps";
import {
  deleteBundleWorkflow,
  upsertBundleWorkflow,
} from "../../../../../workflows/merchandising/workflows";

async function updateBundle(req: MedusaRequest, res: MedusaResponse) {
  const { id } = req.params;
  const merchandisingService: MerchandisingModuleService =
    req.scope.resolve(MERCHANDISING_MODULE);
  const existing = await merchandisingService
    .retrieveBundle(id, { relations: ["items"] })
    .catch(() => null);
  if (!existing) {
    throw new MedusaError(MedusaError.Types.NOT_FOUND, "Bundle not found.");
  }

  const patch = (req.validatedBody ?? req.body) as Partial<UpsertBundleInput>;
  const existingItems = ((existing as any).items ?? []).map((it: any) => ({
    product_variant_id: it.product_variant_id,
    qty: it.qty,
  }));

  const { result } = await upsertBundleWorkflow(req.scope).run({
    input: {
      id,
      name: patch.name ?? existing.name,
      description:
        patch.description !== undefined ? patch.description : existing.description,
      bundle_price_mode: (patch.bundle_price_mode ??
        existing.bundle_price_mode) as any,
      bundle_price:
        patch.bundle_price !== undefined
          ? patch.bundle_price
          : existing.bundle_price,
      image_url:
        patch.image_url !== undefined ? patch.image_url : existing.image_url,
      enabled: patch.enabled !== undefined ? patch.enabled : existing.enabled,
      items: patch.items ?? existingItems,
    },
  });

  res.status(200).json({ bundle: result });
}

export async function POST(req: MedusaRequest, res: MedusaResponse) {
  return updateBundle(req, res);
}

export async function PATCH(req: MedusaRequest, res: MedusaResponse) {
  return updateBundle(req, res);
}

export async function DELETE(req: MedusaRequest, res: MedusaResponse) {
  const { id } = req.params;
  const { result } = await deleteBundleWorkflow(req.scope).run({
    input: { id },
  });
  res.status(200).json(result);
}
