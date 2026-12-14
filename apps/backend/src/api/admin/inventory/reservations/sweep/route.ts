import { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework";
import {
  releaseCartReservations,
  sweepExpiredReservations,
} from "../../../../../lib/inventory-availability";

export const POST = async (
  req: AuthenticatedMedusaRequest<{ cart_id?: string }>,
  res: MedusaResponse
) => {
  const body = (req.validatedBody ?? req.body ?? {}) as { cart_id?: string };
  if (body.cart_id) {
    const released = await releaseCartReservations(req.scope, body.cart_id);
    return res.json({ cart_id: body.cart_id, released_count: released });
  }

  const expiredCount = await sweepExpiredReservations(req.scope);
  return res.json({ expired_count: expiredCount });
};
