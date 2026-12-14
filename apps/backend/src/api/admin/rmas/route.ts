import { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework";
import { ContainerRegistrationKeys } from "@medusajs/framework/utils";
import { RMA_MODULE } from "../../../modules/rma";
import { RmaType } from "../../../modules/rma/models";
import RmaModuleService from "../../../modules/rma/service";
import {
  createRmaWorkflow,
  lookupSerialInWorkshopQc,
} from "../../../workflows/rma/workflows";
import type { StaffActor } from "../../middlewares/authorize-roles";

export const GET = async (
  req: AuthenticatedMedusaRequest,
  res: MedusaResponse
) => {
  const rmaService: RmaModuleService = req.scope.resolve(RMA_MODULE);
  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY);

  const serialQuery =
    typeof req.query.serial === "string" ? req.query.serial.trim() : "";
  if (serialQuery) {
    const match = await lookupSerialInWorkshopQc(req.scope, serialQuery);
    return res.json({ serial_lookup: match });
  }

  const rmas = await rmaService.listRmas(
    {},
    { relations: ["items"], order: { created_at: "DESC" } }
  );

  const customerIds = Array.from(
    new Set(rmas.map((r) => r.customer_id).filter(Boolean))
  );
  const orderIds = Array.from(
    new Set(rmas.map((r) => r.order_id).filter(Boolean))
  );

  const [{ data: customers }, { data: orders }, { data: variants }] =
    await Promise.all([
      customerIds.length > 0
        ? query.graph({
            entity: "customer",
            fields: ["id", "email", "first_name", "last_name"],
            filters: { id: customerIds },
          })
        : Promise.resolve({ data: [] as any[] }),
      orderIds.length > 0
        ? query.graph({
            entity: "order",
            fields: ["id", "display_id", "total", "currency_code"],
            filters: { id: orderIds },
          })
        : Promise.resolve({ data: [] as any[] }),
      query.graph({
        entity: "product_variant",
        fields: ["id", "title", "sku", "product.title"],
      }),
    ]);

  const custMap = new Map((customers as any[]).map((c) => [c.id, c]));
  const ordMap = new Map((orders as any[]).map((o) => [o.id, o]));

  res.json({
    rmas: rmas.map((r) => {
      const cust = custMap.get(r.customer_id);
      const ord = ordMap.get(r.order_id);
      return {
        ...r,
        customer_email: cust?.email ?? null,
        customer_name: cust
          ? `${cust.first_name || ""} ${cust.last_name || ""}`.trim() || cust.email
          : null,
        order_display_id: ord?.display_id ?? null,
        order_total_aud: ord?.total ?? null,
      };
    }),
    variants: (variants as any[]).map((v) => ({
      id: v.id,
      sku: v.sku ?? null,
      title: v.product?.title ? `${v.product.title} (${v.title})` : v.title,
    })),
  });
};

export const POST = async (
  req: AuthenticatedMedusaRequest<any>,
  res: MedusaResponse
) => {
  const actor = (req as any).staffActor as StaffActor | undefined;
  const body = (req.validatedBody ?? req.body ?? {}) as Record<string, any>;

  const { result } = await createRmaWorkflow(req.scope).run({
    input: {
      order_id: body.order_id,
      customer_id: body.customer_id ?? null,
      type: (body.type || RmaType.RETURN) as RmaType,
      reason: body.reason,
      description: body.description ?? null,
      serial_number: body.serial_number ?? null,
      refund_amount: body.refund_amount ?? null,
      replacement_product_variant_id: body.replacement_product_variant_id ?? null,
      actor: actor?.email || actor?.id || "support-staff",
      items: Array.isArray(body.items) ? body.items : [],
    },
  });

  res.status(201).json({ rma: result });
};
