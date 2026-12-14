import { MedusaRequest, MedusaResponse } from "@medusajs/framework";
import { ContainerRegistrationKeys, MedusaError } from "@medusajs/framework/utils";
import {
  releaseCartReservations,
  reserveCartInventory,
} from "../../../../lib/inventory-availability";
import { INVENTORY_OPS_MODULE } from "../../../../modules/inventory-ops";
import { ReservationStatus } from "../../../../modules/inventory-ops/models";
import InventoryOpsModuleService from "../../../../modules/inventory-ops/service";
import type { BundleLineRequest } from "../../../../utils/availability-engine";

export const GET = async (req: MedusaRequest, res: MedusaResponse) => {
  const inventoryOps: InventoryOpsModuleService =
    req.scope.resolve(INVENTORY_OPS_MODULE);
  const cartId =
    typeof req.query.cart_id === "string" ? req.query.cart_id.trim() : "";

  const reservations = cartId
    ? await inventoryOps.listStockReservations({ cart_id: cartId })
    : await inventoryOps.listStockReservations({
        status: ReservationStatus.ACTIVE,
      });

  res.json({ reservations });
};

export const POST = async (req: MedusaRequest, res: MedusaResponse) => {
  const body = (req.body ?? {}) as {
    cart_id?: string;
    ttl_seconds?: number;
    items?: BundleLineRequest[];
  };
  const cartId = typeof body.cart_id === "string" ? body.cart_id.trim() : "";
  if (!cartId) {
    throw new MedusaError(
      MedusaError.Types.INVALID_DATA,
      "cart_id is required to reserve inventory."
    );
  }

  let items: BundleLineRequest[] = Array.isArray(body.items) ? body.items : [];
  if (items.length === 0) {
    const query = req.scope.resolve(ContainerRegistrationKeys.QUERY);
    const {
      data: [cart],
    } = await query.graph({
      entity: "cart",
      fields: ["id", "items.variant_id", "items.quantity", "items.metadata"],
      filters: { id: cartId },
    });
    if (!cart) {
      throw new MedusaError(
        MedusaError.Types.NOT_FOUND,
        `Cart ${cartId} not found.`
      );
    }
    items = ((cart as any).items ?? [])
      .filter((it: any) => Boolean(it?.variant_id))
      .map((it: any) => ({
        product_variant_id: it.variant_id,
        quantity: Number(it.quantity ?? 1),
        bundle_id:
          typeof it.metadata?.bundle_id === "string"
            ? it.metadata.bundle_id
            : null,
        is_bundle_parent: Boolean(it.metadata?.is_bundle_parent),
      }));
  }

  const headerTtl = req.headers["x-reservation-ttl-seconds"];
  const ttlSeconds =
    typeof body.ttl_seconds === "number"
      ? body.ttl_seconds
      : typeof headerTtl === "string" && Number.isFinite(Number(headerTtl))
        ? Number(headerTtl)
        : undefined;

  const result = await reserveCartInventory(req.scope, cartId, items, {
    ttlSeconds,
  });

  res.status(200).json({
    reservations: result.reservations,
    dispatch_eta: result.dispatchEta,
  });
};

export const DELETE = async (req: MedusaRequest, res: MedusaResponse) => {
  const cartId =
    typeof req.query.cart_id === "string"
      ? req.query.cart_id.trim()
      : typeof (req.body as any)?.cart_id === "string"
        ? (req.body as any).cart_id.trim()
        : "";

  if (!cartId) {
    throw new MedusaError(
      MedusaError.Types.INVALID_DATA,
      "cart_id is required to release reservations."
    );
  }

  const releasedCount = await releaseCartReservations(req.scope, cartId);
  res.json({ cart_id: cartId, released_count: releasedCount });
};
