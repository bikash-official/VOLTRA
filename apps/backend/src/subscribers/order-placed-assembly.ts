import { ContainerRegistrationKeys } from "@medusajs/framework/utils";
import type { SubscriberArgs, SubscriberConfig } from "@medusajs/medusa";
import { createAssemblyWorkOrderWorkflow } from "../workflows/assembly/workflows/work-order-workflows";

export default async function orderPlacedAssemblyHandler({
  event: { data },
  container,
}: SubscriberArgs<{ id: string }>) {
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER);

  try {
    await createAssemblyWorkOrderWorkflow(container).run({
      input: { orderId: data.id },
    });
  } catch (err: any) {
    logger.error(
      `Failed processing assembly work order on order.placed for ${data.id}: ${
        err?.message || err
      }`
    );
  }
}

export const config: SubscriberConfig = {
  event: "order.placed",
};
