import { Button, Section, Text } from "@react-email/components";
import * as React from "react";
import {
  COREWAVE_EMAIL_COLORS,
  CoreWaveEmailLayout,
} from "./corewave-email-layout";

export interface ShippingNoticeEmailProps {
  customerName: string;
  orderNumber: string;
  carrierName: string;
  trackingNumber: string;
  trackingUrl: string;
  estimatedDeliveryWindow: string;
  dispatchWarehouse?: string;
  destinationPostcode: string;
  orderUrl: string;
}

export function ShippingNoticeEmail({
  customerName,
  orderNumber,
  carrierName,
  trackingNumber,
  trackingUrl,
  estimatedDeliveryWindow,
  dispatchWarehouse = "CoreWave Sydney Hub (Lidcombe NSW)",
  destinationPostcode,
  orderUrl,
}: ShippingNoticeEmailProps) {
  return (
    <CoreWaveEmailLayout
      preview={`CoreWave order #${orderNumber} dispatched via ${carrierName} — Tracking ${trackingNumber}`}
      eyebrow={`Dispatched · Order #${orderNumber}`}
      heading={`Your hardware is on its way, ${customerName}.`}
    >
      <Text
        style={{
          margin: "0 0 16px 0",
          fontSize: "14px",
          lineHeight: "22px",
          color: COREWAVE_EMAIL_COLORS.textSecondary,
        }}
      >
        Your order has left <strong>{dispatchWarehouse}</strong> and been handed
        to <strong>{carrierName}</strong> for delivery to postcode{" "}
        <strong>{destinationPostcode}</strong>.
      </Text>

      <Section
        style={{
          backgroundColor: COREWAVE_EMAIL_COLORS.subtleBg,
          border: `1px solid ${COREWAVE_EMAIL_COLORS.border}`,
          borderRadius: "8px",
          padding: "16px",
          marginBottom: "20px",
        }}
      >
        <Text
          style={{
            margin: "0 0 4px 0",
            fontSize: "11px",
            fontWeight: 700,
            textTransform: "uppercase",
            letterSpacing: "0.12em",
            color: COREWAVE_EMAIL_COLORS.textMuted,
          }}
        >
          Consignment / Tracking Reference
        </Text>
        <Text
          style={{
            margin: "0 0 12px 0",
            fontSize: "16px",
            fontWeight: 700,
            fontFamily: "monospace",
            color: COREWAVE_EMAIL_COLORS.graphite,
          }}
        >
          {trackingNumber}
        </Text>
        <Text
          style={{
            margin: 0,
            fontSize: "13px",
            color: COREWAVE_EMAIL_COLORS.textSecondary,
          }}
        >
          <strong>Estimated AU Delivery:</strong> {estimatedDeliveryWindow}
        </Text>
      </Section>

      <Section>
        <Button
          href={trackingUrl}
          style={{
            backgroundColor: COREWAVE_EMAIL_COLORS.blue,
            color: "#FFFFFF",
            fontSize: "13px",
            fontWeight: 700,
            textDecoration: "none",
            padding: "12px 22px",
            borderRadius: "8px",
            display: "inline-block",
            marginRight: "10px",
          }}
        >
          Track Consignment
        </Button>
        <Button
          href={orderUrl}
          style={{
            backgroundColor: COREWAVE_EMAIL_COLORS.navy,
            color: "#FFFFFF",
            fontSize: "13px",
            fontWeight: 700,
            textDecoration: "none",
            padding: "12px 18px",
            borderRadius: "8px",
            display: "inline-block",
          }}
        >
          View Order Details
        </Button>
      </Section>
    </CoreWaveEmailLayout>
  );
}
