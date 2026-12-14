import { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework";
import { ContainerRegistrationKeys } from "@medusajs/framework/utils";
import { INVENTORY_OPS_MODULE } from "../../../modules/inventory-ops";
import { WarehouseLocationKind } from "../../../modules/inventory-ops/models";
import InventoryOpsModuleService from "../../../modules/inventory-ops/service";
import { upsertWarehouseRuleWorkflow } from "../../../workflows/inventory-ops/workflows";

export const GET = async (
  req: AuthenticatedMedusaRequest,
  res: MedusaResponse
) => {
  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY);
  const inventoryOps: InventoryOpsModuleService =
    req.scope.resolve(INVENTORY_OPS_MODULE);

  const [{ data: stockLocations }, rules] = await Promise.all([
    query.graph({
      entity: "stock_location",
      fields: ["id", "name", "address.*"],
    }),
    inventoryOps.listWarehouseRules({}, { order: { location_name: "ASC" } }),
  ]);

  const ruleMap = new Map(rules.map((r) => [r.stock_location_id, r]));

  const warehouses = (stockLocations as any[]).map((loc) => {
    const r = ruleMap.get(loc.id);
    const inferredPartner =
      String(loc.name || "").toLowerCase().includes("partner") ||
      String(loc.name || "").toLowerCase().includes("melbourne");
    return {
      stock_location_id: loc.id,
      location_name: r?.location_name || loc.name,
      address: loc.address ?? null,
      location_kind:
        r?.location_kind ??
        (inferredPartner
          ? WarehouseLocationKind.PARTNER_HUB
          : WarehouseLocationKind.COREWAVE_HUB),
      processing_days: r?.processing_days ?? (inferredPartner ? 2 : 1),
      low_stock_threshold: r?.low_stock_threshold ?? 5,
      pickup_enabled: r?.pickup_enabled ?? !inferredPartner,
      pickup_postcodes: r?.pickup_postcodes ?? null,
      carrier_transit_days_metro: r?.carrier_transit_days_metro ?? 2,
      carrier_transit_days_regional: r?.carrier_transit_days_regional ?? 5,
      carrier_transit_days_remote: r?.carrier_transit_days_remote ?? 7,
      rule_id: r?.id ?? null,
    };
  });

  res.json({ warehouses });
};

export const POST = async (
  req: AuthenticatedMedusaRequest<any>,
  res: MedusaResponse
) => {
  const body = (req.validatedBody ?? req.body ?? {}) as Record<string, any>;
  const { result: saved } = await upsertWarehouseRuleWorkflow(req.scope).run({
    input: {
      stock_location_id: body.stock_location_id,
      location_name: body.location_name,
      location_kind: body.location_kind,
      processing_days: body.processing_days,
      low_stock_threshold: body.low_stock_threshold,
      pickup_enabled: body.pickup_enabled,
      pickup_postcodes: body.pickup_postcodes,
      carrier_transit_days_metro: body.carrier_transit_days_metro,
      carrier_transit_days_regional: body.carrier_transit_days_regional,
      carrier_transit_days_remote: body.carrier_transit_days_remote,
    },
  });

  res.status(200).json({ warehouse: saved });
};
