import { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework";
import { INVENTORY_OPS_MODULE } from "../../../modules/inventory-ops";
import InventoryOpsModuleService from "../../../modules/inventory-ops/service";
import { upsertWarehouseRuleWorkflow } from "../../../workflows/inventory-ops/workflows";

export const GET = async (
  req: AuthenticatedMedusaRequest,
  res: MedusaResponse
) => {
  const inventoryOps: InventoryOpsModuleService =
    req.scope.resolve(INVENTORY_OPS_MODULE);
  const rules = await inventoryOps.listWarehouseRules(
    {},
    { order: { location_name: "ASC" } }
  );

  res.json({
    dispatch_rules: rules.map((r) => ({
      id: r.id,
      stock_location_id: r.stock_location_id,
      location_name: r.location_name,
      location_kind: r.location_kind,
      processing_days: r.processing_days,
      carrier_transit_days_metro: r.carrier_transit_days_metro,
      carrier_transit_days_regional: r.carrier_transit_days_regional,
      carrier_transit_days_remote: r.carrier_transit_days_remote,
      pickup_enabled: r.pickup_enabled,
      pickup_postcodes: r.pickup_postcodes,
    })),
    ttl_minutes: Math.max(
      1,
      Number(process.env.COREWAVE_RESERVATION_TTL_MINUTES || 15)
    ),
    carrier_disclaimer:
      "Local AU carrier transit days and pickup zones are development rules feeding the server dispatch-ETA calculator.",
  });
};

export const POST = async (
  req: AuthenticatedMedusaRequest<{
    stock_location_id: string;
    processing_days?: number;
    carrier_transit_days_metro?: number;
    carrier_transit_days_regional?: number;
    carrier_transit_days_remote?: number;
    pickup_enabled?: boolean;
  }>,
  res: MedusaResponse
) => {
  const body = (req.validatedBody ?? req.body ?? {}) as Record<string, any>;
  const { result: saved } = await upsertWarehouseRuleWorkflow(req.scope).run({
    input: {
      stock_location_id: body.stock_location_id,
      location_name: body.location_name,
      processing_days: body.processing_days,
      carrier_transit_days_metro: body.carrier_transit_days_metro,
      carrier_transit_days_regional: body.carrier_transit_days_regional,
      carrier_transit_days_remote: body.carrier_transit_days_remote,
      pickup_enabled: body.pickup_enabled,
    },
  });

  res.status(200).json({ dispatch_rule: saved });
};
