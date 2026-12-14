import { ContainerRegistrationKeys } from "@medusajs/framework/utils";
import type { SubscriberArgs, SubscriberConfig } from "@medusajs/medusa";
import {
  commitOrderInventory,
  releaseCartReservations,
} from "../lib/inventory-availability";

export default async function orderInventoryHandler({
  event,
  container,
}: SubscriberArgs<{ id: string }>) {
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER);
  const query = container.resolve(ContainerRegistrationKeys.QUERY);

  try {
    if (event.name === "order.placed") {
      await commitOrderInventory(container, event.data.id);
    } else if (event.name === "order.canceled") {
      const {
        data: [order],
      } = await query.graph({
        entity: "order",
        fields: ["id", "cart.id"],
        filters: { id: event.data.id },
      });
      const resolvedCartId = (order as any)?.cart?.id ?? null;
      if (resolvedCartId) {
        await releaseCartReservations(container, resolvedCartId);
      }
    }
  } catch (err: any) {
    logger.error(
      `[order-inventory] Failed processing '${event.name}' for order ${event.data.id}: ${
        err?.message || String(err)
      }`
    );
  }
}

export const config: SubscriberConfig = {
  event: ["order.placed", "order.canceled"],
};
