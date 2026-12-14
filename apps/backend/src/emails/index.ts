import { render } from "@react-email/components";
import * as React from "react";
import {
  OrderConfirmationEmail,
  type OrderConfirmationEmailProps,
} from "./order-confirmation";
import {
  QuoteApprovalEmail,
  type QuoteApprovalEmailProps,
} from "./quote-approval";
import { RmaUpdateEmail, type RmaUpdateEmailProps } from "./rma-update";
import {
  ShippingNoticeEmail,
  type ShippingNoticeEmailProps,
} from "./shipping-notice";

export type CoreWaveEmailPayload =
  | { template: "order-confirmation"; props: OrderConfirmationEmailProps }
  | { template: "shipping-notice"; props: ShippingNoticeEmailProps }
  | { template: "rma-update"; props: RmaUpdateEmailProps }
  | { template: "quote-approval"; props: QuoteApprovalEmailProps };

export interface RenderedCoreWaveEmail {
  subject: string;
  html: string;
  text: string;
}

export async function renderCoreWaveEmail(
  payload: CoreWaveEmailPayload
): Promise<RenderedCoreWaveEmail> {
  let element: React.ReactElement;
  let subject: string;

  switch (payload.template) {
    case "order-confirmation":
      subject = `CoreWave Order #${payload.props.orderNumber} Confirmed`;
      element = React.createElement(OrderConfirmationEmail, payload.props);
      break;
    case "shipping-notice":
      subject = `CoreWave Order #${payload.props.orderNumber} Dispatched (${payload.props.carrierName})`;
      element = React.createElement(ShippingNoticeEmail, payload.props);
      break;
    case "rma-update":
      subject = `CoreWave RMA #${payload.props.rmaNumber} Update — ${payload.props.statusLabel}`;
      element = React.createElement(RmaUpdateEmail, payload.props);
      break;
    case "quote-approval":
      subject = `CoreWave B2B Quote #${payload.props.quoteNumber} Approved for ${payload.props.companyName}`;
      element = React.createElement(QuoteApprovalEmail, payload.props);
      break;
  }

  const [html, text] = await Promise.all([
    render(element),
    render(element, { plainText: true }),
  ]);

  return { subject, html, text };
}

export {
  OrderConfirmationEmail,
  ShippingNoticeEmail,
  RmaUpdateEmail,
  QuoteApprovalEmail,
};
