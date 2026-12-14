import { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework";
import { ContainerRegistrationKeys, MedusaError } from "@medusajs/framework/utils";
import { BRAND_MODULE } from "../../../../modules/brand";
import BrandModuleService from "../../../../modules/brand/service";
import {
  deleteBrandWorkflow,
  upsertBrandWorkflow,
} from "../../../../workflows/brand/workflows";

export const GET = async (
  req: AuthenticatedMedusaRequest,
  res: MedusaResponse
) => {
  const brandService: BrandModuleService = req.scope.resolve(BRAND_MODULE);
  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY);
  const brand = await brandService.retrieveBrand(req.params.id).catch(() => null);
  if (!brand) {
    throw new MedusaError(
      MedusaError.Types.NOT_FOUND,
      `Brand ${req.params.id} not found.`
    );
  }
  const { data: linked } = await query
    .graph({
      entity: "corewave_brand",
      fields: ["id", "products.id", "products.title", "products.handle"],
      filters: { id: brand.id },
    })
    .catch(() => ({ data: [] }));

  res.json({
    brand: {
      ...brand,
      products: linked?.[0]?.products ?? [],
    },
  });
};

export const POST = async (
  req: AuthenticatedMedusaRequest<any>,
  res: MedusaResponse
) => {
  const { result } = await upsertBrandWorkflow(req.scope).run({
    input: { ...req.body, id: req.params.id },
  });
  res.json({ brand: result });
};

export const DELETE = async (
  req: AuthenticatedMedusaRequest,
  res: MedusaResponse
) => {
  const { result } = await deleteBrandWorkflow(req.scope).run({
    input: { id: req.params.id },
  });
  res.json(result);
};
