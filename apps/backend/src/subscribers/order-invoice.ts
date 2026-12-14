import { ContainerRegistrationKeys } from "@medusajs/framework/utils";
import type { SubscriberArgs, SubscriberConfig } from "@medusajs/medusa";
import { FINANCE_OPS_MODULE } from "../modules/finance-ops";
import { InvoiceStatus } from "../modules/finance-ops/models";
import FinanceOpsModuleService from "../modules/finance-ops/service";
import { generateInvoiceForOrderWorkflow } from "../workflows/finance-ops/workflows";

export default async function orderInvoiceHandler({
  event,
  container,
}: SubscriberArgs<{ id?: string; order_id?: string }>) {
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER);
  const financeOps: FinanceOpsModuleService =
    container.resolve(FINANCE_OPS_MODULE);

  try {
    if (event.name === "order.placed" && event.data?.id) {
      await generateInvoiceForOrderWorkflow(container).run({
        input: { order_id: event.data.id },
      });
      return;
    }

    if (event.name === "payment.captured" && event.data?.id) {
      const query = container.resolve(ContainerRegistrationKeys.QUERY);
      const {
        data: [payment],
      } = await query.graph({
        entity: "payment",
        fields: ["id", "payment_collection.id"],
        filters: { id: event.data.id },
      });
      const pcId = (payment as any)?.payment_collection?.id;
      if (!pcId) return;

      const { data: orders } = await query.graph({
        entity: "order",
        fields: ["id", "payment_collections.id"],
      });
      const matchedOrder = (orders as any[]).find((o) =>
        (o.payment_collections ?? []).some((pc: any) => pc.id === pcId)
      );
      if (!matchedOrder) return;

      const [inv] = await financeOps.listInvoiceRecords({
        order_id: matchedOrder.id,
      });
      if (inv && inv.status !== InvoiceStatus.PAID) {
        await financeOps.updateInvoiceRecords({
          id: inv.id,
          status: InvoiceStatus.PAID,
        });
      }
    }
  } catch (err: any) {
    logger.warn(
      `[order-invoice] Subscriber failed on '${event.name}': ${
        err?.message || String(err)
      }`
    );
  }
}

export const config: SubscriberConfig = {
  event: ["order.placed", "payment.captured"],
};
