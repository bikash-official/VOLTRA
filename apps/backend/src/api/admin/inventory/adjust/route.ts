import { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework";
import { MedusaError, Modules } from "@medusajs/framework/utils";

export const POST = async (
  req: AuthenticatedMedusaRequest<{
    inventory_item_id: string;
    stock_location_id: string;
    adjustment?: number;
    stocked_quantity?: number;
  }>,
  res: MedusaResponse
) => {
  const body = req.validatedBody ?? req.body;
  const inventoryService = req.scope.resolve(Modules.INVENTORY) as any;

  const levels = await inventoryService.listInventoryLevels({
    inventory_item_id: body.inventory_item_id,
    location_id: body.stock_location_id,
  });
  const current = levels?.[0];
  const beforeQty = Number(current?.stocked_quantity ?? 0);

  let delta: number;
  if (typeof body.stocked_quantity === "number") {
    const target = Math.max(0, Math.round(body.stocked_quantity));
    delta = target - beforeQty;
  } else if (typeof body.adjustment === "number") {
    delta = Math.round(body.adjustment);
  } else {
    throw new MedusaError(
      MedusaError.Types.INVALID_DATA,
      "Provide either stocked_quantity or adjustment."
    );
  }

  const nextQty = Math.max(0, beforeQty + delta);
  const actualDelta = nextQty - beforeQty;

  if (current) {
    if (actualDelta !== 0) {
      await inventoryService.adjustInventory(
        body.inventory_item_id,
        body.stock_location_id,
        actualDelta
      );
    }
  } else {
    await inventoryService.createInventoryLevels({
      inventory_item_id: body.inventory_item_id,
      location_id: body.stock_location_id,
      stocked_quantity: nextQty,
    });
  }

  res.status(200).json({
    inventory_item_id: body.inventory_item_id,
    stock_location_id: body.stock_location_id,
    before_quantity: beforeQty,
    stocked_quantity: nextQty,
    delta: actualDelta,
  });
};
