import { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework";
import { ContainerRegistrationKeys, MedusaError } from "@medusajs/framework/utils";
import { SUPPLIER_MODULE } from "../../../../modules/supplier";
import { SupplierStatus } from "../../../../modules/supplier/models";
import SupplierModuleService from "../../../../modules/supplier/service";
import {
  archiveSupplierWorkflow,
  upsertSupplierWorkflow,
} from "../../../../workflows/supplier/workflows";

export const GET = async (
  req: AuthenticatedMedusaRequest,
  res: MedusaResponse
) => {
  const svc: SupplierModuleService = req.scope.resolve(SUPPLIER_MODULE);
  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY);

  const supplier = await svc.retrieveSupplier(req.params.id).catch(() => null);
  if (!supplier) {
    throw new MedusaError(MedusaError.Types.NOT_FOUND, "Supplier not found.");
  }

  const supplierProducts = await svc.listSupplierProducts({
    supplier_id: supplier.id,
  });

  const variantIds = Array.from(
    new Set(supplierProducts.map((sp) => sp.product_variant_id))
  );
  let variantMap = new Map<string, any>();
  if (variantIds.length > 0) {
    const { data: variants } = await query.graph({
      entity: "product_variant",
      fields: ["id", "title", "sku", "product.id", "product.title", "product.handle"],
      filters: { id: variantIds },
    });
    variantMap = new Map((variants as any[]).map((v) => [v.id, v]));
  }

  res.json({
    supplier,
    products: supplierProducts.map((sp) => ({
      ...sp,
      variant: variantMap.get(sp.product_variant_id) ?? null,
    })),
  });
};

export const POST = async (
  req: AuthenticatedMedusaRequest<any>,
  res: MedusaResponse
) => {
  const existing = await (
    req.scope.resolve(SUPPLIER_MODULE) as SupplierModuleService
  )
    .retrieveSupplier(req.params.id)
    .catch(() => null);
  if (!existing) {
    throw new MedusaError(MedusaError.Types.NOT_FOUND, "Supplier not found.");
  }

  const body = (req.validatedBody ?? req.body ?? {}) as Record<string, any>;
  const { result } = await upsertSupplierWorkflow(req.scope).run({
    input: {
      id: existing.id,
      name: body.name ?? existing.name,
      code: body.code ?? existing.code,
      contacts:
        body.contacts !== undefined ? body.contacts : existing.contacts,
      currency: body.currency ?? existing.currency,
      lead_time_days:
        body.lead_time_days !== undefined
          ? body.lead_time_days
          : existing.lead_time_days,
      status: body.status ?? (existing.status as SupplierStatus),
      api_adapter: body.api_adapter ?? existing.api_adapter,
    },
  });

  res.json({ supplier: result });
};

export const DELETE = async (
  req: AuthenticatedMedusaRequest,
  res: MedusaResponse
) => {
  const { result: archived } = await archiveSupplierWorkflow(req.scope).run({
    input: { id: req.params.id },
  });

  res.json({ supplier: archived, archived: true });
};
