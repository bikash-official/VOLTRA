import { ContainerRegistrationKeys } from "@medusajs/framework/utils";
import type { SubscriberArgs, SubscriberConfig } from "@medusajs/medusa";
import { renderCoreWaveEmail } from "../emails";

interface EmailTriggerPayload {
  id?: string;
  order_id?: string;
  quote_id?: string;
  rma_id?: string;
  [key: string]: unknown;
}

function getStorefrontBaseUrl(): string {
  return (
    process.env.STOREFRONT_URL ||
    process.env.NEXT_PUBLIC_BASE_URL ||
    "http://localhost:8000"
  ).replace(/\/+$/, "");
}

function formatAuDate(date: Date = new Date()): string {
  return date.toLocaleDateString("en-AU", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export default async function corewaveEmailDispatcher({
  event,
  container,
}: SubscriberArgs<EmailTriggerPayload>) {
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER);
  const query = container.resolve(ContainerRegistrationKeys.QUERY);
  const baseUrl = getStorefrontBaseUrl();

  try {
    if (event.name === "order.placed" && event.data?.id) {
      const {
        data: [order],
      } = await query.graph({
        entity: "order",
        fields: [
          "id",
          "display_id",
          "email",
          "total",
          "subtotal",
          "shipping_total",
          "tax_total",
          "metadata",
          "items.title",
          "items.variant_sku",
          "items.quantity",
          "items.unit_price",
          "shipping_address.first_name",
          "shipping_address.last_name",
          "shipping_address.company",
          "shipping_address.address_1",
          "shipping_address.city",
          "shipping_address.province",
          "shipping_address.postal_code",
          "shipping_methods.name",
        ],
        filters: { id: event.data.id },
      });

      if (!order) return;
      const addr = (order as any).shipping_address;
      const shippingAddressLines = addr
        ? [
            [addr.first_name, addr.last_name].filter(Boolean).join(" "),
            addr.company || "",
            addr.address_1 || "",
            [addr.city, addr.province, addr.postal_code].filter(Boolean).join(" "),
          ].filter(Boolean)
        : [];

      const rendered = await renderCoreWaveEmail({
        template: "order-confirmation",
        props: {
          customerName: addr?.first_name || "Valued Customer",
          orderNumber: `CW-${order.display_id || order.id}`,
          orderDateAu: formatAuDate(),
          items: ((order as any).items || []).map((item: any) => ({
            title: item.title || "CoreWave Hardware Item",
            sku: item.variant_sku || null,
            quantity: Number(item.quantity || 1),
            unitPriceAud: Number(item.unit_price || 0),
          })),
          subtotalAud: Number((order as any).subtotal ?? (order as any).total ?? 0),
          shippingAud: Number((order as any).shipping_total ?? 0),
          gstAud: Number((order as any).tax_total ?? 0),
          totalAud: Number((order as any).total ?? 0),
          shippingMethod:
            (order as any).shipping_methods?.[0]?.name || "Standard Metro",
          shippingAddressLines,
          isCustomPcBuild: Boolean((order as any).metadata?.is_custom_pc_build),
          orderUrl: `${baseUrl}/au/order/confirmed/${order.id}`,
        },
      });

      logger.info(
        `[corewave-email] Rendered order-confirmation for ${order.email || order.id} | subject="${rendered.subject}" | htmlBytes=${rendered.html.length}`
      );
      return;
    }

    if (event.name === "shipment.created" && event.data?.id) {
      const rendered = await renderCoreWaveEmail({
        template: "shipping-notice",
        props: {
          customerName: "CoreWave Customer",
          orderNumber: String(event.data.order_id || event.data.id),
          carrierName: "CoreWave AU Dispatch",
          trackingNumber: String(event.data.id),
          trackingUrl: `${baseUrl}/au/account/orders`,
          estimatedDeliveryWindow: "2–5 business days",
          destinationPostcode: "2000",
          orderUrl: `${baseUrl}/au/account/orders`,
        },
      });
      logger.info(
        `[corewave-email] Rendered shipping-notice | subject="${rendered.subject}" | htmlBytes=${rendered.html.length}`
      );
      return;
    }

    if (
      event.name === "rma.approved" ||
      event.name === "rma.rejected" ||
      event.name === "rma.completed"
    ) {
      const statusMap: Record<string, string> = {
        "rma.approved": "Approved",
        "rma.rejected": "Closed — Rejected",
        "rma.completed": "Completed",
      };
      const rmaId = String(event.data?.rma_id || event.data?.id || "RMA");
      const rendered = await renderCoreWaveEmail({
        template: "rma-update",
        props: {
          customerName: "CoreWave Customer",
          rmaNumber: rmaId,
          orderNumber: String(event.data?.order_id || "CoreWave Order"),
          statusLabel: statusMap[event.name] || "Updated",
          productTitle: "CoreWave Hardware Claim",
          technicianNote: "Updated by CoreWave Sydney RMA & Workshop QC team.",
          nextStepInstruction: "Sign in to your CoreWave portal to view full RMA notes.",
          rmaPortalUrl: `${baseUrl}/au/account/rmas`,
        },
      });
      logger.info(
        `[corewave-email] Rendered rma-update (${event.name}) | subject="${rendered.subject}" | htmlBytes=${rendered.html.length}`
      );
      return;
    }

    if (event.name === "quote.approved") {
      const quoteId = String(event.data?.quote_id || event.data?.id || "QUOTE");
      const rendered = await renderCoreWaveEmail({
        template: "quote-approval",
        props: {
          recipientName: "Procurement Contact",
          companyName: "CoreWave B2B Account",
          quoteNumber: quoteId,
          approvedByName: "CoreWave Sales & Finance",
          itemCount: 1,
          subtotalExclGstAud: 0,
          gstAud: 0,
          totalInclGstAud: 0,
          validUntilAu: formatAuDate(new Date(Date.now() + 14 * 86400 * 1000)),
          quoteUrl: `${baseUrl}/au/account/quotes/details/${quoteId}`,
        },
      });
      logger.info(
        `[corewave-email] Rendered quote-approval | subject="${rendered.subject}" | htmlBytes=${rendered.html.length}`
      );
    }
  } catch (err: any) {
    logger.warn(
      `[corewave-email] Non-fatal email render warning on '${event.name}': ${err?.message || String(err)}`
    );
  }
}

export const config: SubscriberConfig = {
  event: [
    "order.placed",
    "shipment.created",
    "rma.approved",
    "rma.rejected",
    "rma.completed",
    "quote.approved",
  ],
};
