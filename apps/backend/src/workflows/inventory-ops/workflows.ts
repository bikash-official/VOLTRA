import {
  createStep,
  createWorkflow,
  StepResponse,
  WorkflowResponse,
} from "@medusajs/framework/workflows-sdk";
import { INVENTORY_OPS_MODULE } from "../../modules/inventory-ops";
import { WarehouseLocationKind } from "../../modules/inventory-ops/models";
import InventoryOpsModuleService from "../../modules/inventory-ops/service";

export interface UpsertWarehouseRuleInput {
  stock_location_id: string;
  location_name?: string;
  location_kind?: WarehouseLocationKind | "corewave_hub" | "partner_hub";
  processing_days?: number;
  low_stock_threshold?: number;
  pickup_enabled?: boolean;
  pickup_postcodes?: string[] | null;
  carrier_transit_days_metro?: number;
  carrier_transit_days_regional?: number;
  carrier_transit_days_remote?: number;
}

const upsertWarehouseRuleStep = createStep(
  "upsert-warehouse-rule",
  async (input: UpsertWarehouseRuleInput, { container }) => {
    const inventoryOps: InventoryOpsModuleService =
      container.resolve(INVENTORY_OPS_MODULE);
    const [existing] = await inventoryOps.listWarehouseRules({
      stock_location_id: input.stock_location_id,
    });

    const payload = {
      stock_location_id: input.stock_location_id,
      location_name:
        input.location_name || existing?.location_name || input.stock_location_id,
      location_kind:
        (input.location_kind as WarehouseLocationKind) ||
        existing?.location_kind ||
        WarehouseLocationKind.COREWAVE_HUB,
      processing_days:
        input.processing_days !== undefined
          ? Math.max(0, Math.round(Number(input.processing_days)))
          : existing?.processing_days ?? 1,
      low_stock_threshold:
        input.low_stock_threshold !== undefined
          ? Math.max(0, Math.round(Number(input.low_stock_threshold)))
          : existing?.low_stock_threshold ?? 5,
      pickup_enabled:
        input.pickup_enabled !== undefined
          ? Boolean(input.pickup_enabled)
          : existing?.pickup_enabled ?? false,
      pickup_postcodes: (input.pickup_postcodes !== undefined
        ? input.pickup_postcodes
        : existing?.pickup_postcodes ?? null) as unknown as Record<
        string,
        unknown
      > | null,
      carrier_transit_days_metro:
        input.carrier_transit_days_metro !== undefined
          ? Math.max(1, Math.round(Number(input.carrier_transit_days_metro)))
          : existing?.carrier_transit_days_metro ?? 2,
      carrier_transit_days_regional:
        input.carrier_transit_days_regional !== undefined
          ? Math.max(1, Math.round(Number(input.carrier_transit_days_regional)))
          : existing?.carrier_transit_days_regional ?? 5,
      carrier_transit_days_remote:
        input.carrier_transit_days_remote !== undefined
          ? Math.max(1, Math.round(Number(input.carrier_transit_days_remote)))
          : existing?.carrier_transit_days_remote ?? 7,
    };

    const saved = existing
      ? await inventoryOps.updateWarehouseRules({ id: existing.id, ...payload })
      : await inventoryOps.createWarehouseRules(payload);

    return new StepResponse(saved);
  }
);

export const upsertWarehouseRuleWorkflow = createWorkflow(
  "upsert-warehouse-rule",
  (input: UpsertWarehouseRuleInput) =>
    new WorkflowResponse(upsertWarehouseRuleStep(input))
);
