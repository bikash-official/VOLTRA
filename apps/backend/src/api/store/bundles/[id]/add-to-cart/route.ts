import { MedusaRequest, MedusaResponse } from "@medusajs/framework";
import { MedusaError } from "@medusajs/framework/utils";
import { addToCartWorkflow } from "@medusajs/medusa/core-flows";
import { MERCHANDISING_MODULE } from "../../../../../modules/merchandising";
import MerchandisingModuleService from "../../../../../modules/merchandising/service";

export const POST = async (req: MedusaRequest, res: MedusaResponse) => {
  const { id: bundleId } = req.params;
  const body = (req.body ?? {}) as { cart_id?: string; quantity?: number };
  const cartId = typeof body.cart_id === "string" ? body.cart_id.trim() : "";
  const qty = Math.max(1, Math.round(Number(body.quantity ?? 1)));

  if (!cartId) {
    throw new MedusaError(
      MedusaError.Types.INVALID_DATA,
      "cart_id is required."
    );
  }

  const merchandising: MerchandisingModuleService =
    req.scope.resolve(MERCHANDISING_MODULE);
  const bundle = await merchandising
    .retrieveBundle(bundleId, { relations: ["items"] })
    .catch(() => null);

  if (!bundle || !bundle.enabled) {
    throw new MedusaError(
      MedusaError.Types.NOT_FOUND,
      `Active bundle ${bundleId} not found.`
    );
  }

  const items = ((bundle as any).items ?? []).map((it: any) => ({
    variant_id: it.product_variant_id as string,
    quantity: Math.max(1, Number(it.qty ?? 1)) * qty,
    metadata: {
      bundle_id: bundle.id,
      bundle_name: bundle.name,
    },
  }));

  if (!items.length) {
    throw new MedusaError(
      MedusaError.Types.INVALID_DATA,
      `Bundle ${bundle.name} contains no component items.`
    );
  }

  await addToCartWorkflow(req.scope).run({
    input: {
      cart_id: cartId,
      items,
    },
  });

  res.status(200).json({
    bundle_id: bundle.id,
    cart_id: cartId,
    added_components: items.length,
  });
};
