import { Button, Column, Hr, Row, Section, Text } from "@react-email/components";
import * as React from "react";
import {
  COREWAVE_EMAIL_COLORS,
  CoreWaveEmailLayout,
  formatAud,
} from "./corewave-email-layout";

export interface OrderConfirmationLineItem {
  title: string;
  sku?: string | null;
  quantity: number;
  unitPriceAud: number;
}

export interface OrderConfirmationEmailProps {
  customerName: string;
  orderNumber: string;
  orderDateAu: string;
  items: OrderConfirmationLineItem[];
  subtotalAud: number;
  shippingAud: number;
  gstAud: number;
  totalAud: number;
  shippingMethod: string;
  shippingAddressLines?: string[];
  isCustomPcBuild?: boolean;
  orderUrl: string;
}

export function OrderConfirmationEmail({
  customerName,
  orderNumber,
  orderDateAu,
  items,
  subtotalAud,
  shippingAud,
  gstAud,
  totalAud,
  shippingMethod,
  shippingAddressLines,
  isCustomPcBuild = false,
  orderUrl,
}: OrderConfirmationEmailProps) {
  return (
    <CoreWaveEmailLayout
      preview={`CoreWave order #${orderNumber} confirmed (${formatAud(totalAud)} AUD Incl. GST)`}
      eyebrow={`Order Confirmed · #${orderNumber}`}
      heading={`Thanks ${customerName}, we have locked in your hardware order.`}
    >
      <Text
        style={{
          margin: "0 0 16px 0",
          fontSize: "14px",
          lineHeight: "22px",
          color: COREWAVE_EMAIL_COLORS.textSecondary,
        }}
      >
        Your order placed on <strong>{orderDateAu}</strong> is confirmed and
        allocated at our Sydney fulfilment hub.{" "}
        {isCustomPcBuild
          ? "Because your order includes a Custom PC Build, a dedicated Workshop Assembly Work Order has been queued for serial logging and 6-point QC stress testing."
          : "You will receive a tracking dispatch email as soon as our Sydney team hands your parcel to the courier."}
      </Text>

      <Section
        style={{
          backgroundColor: COREWAVE_EMAIL_COLORS.subtleBg,
          border: `1px solid ${COREWAVE_EMAIL_COLORS.border}`,
          borderRadius: "8px",
          padding: "14px 16px",
          marginBottom: "18px",
        }}
      >
        <Text
          style={{
            margin: "0 0 10px 0",
            fontSize: "11px",
            fontWeight: 700,
            textTransform: "uppercase",
            letterSpacing: "0.12em",
            color: COREWAVE_EMAIL_COLORS.graphite,
          }}
        >
          Order Summary ({shippingMethod})
        </Text>

        {items.map((item, idx) => (
          <Row
            key={`${item.sku || item.title}-${idx}`}
            style={{
              paddingBottom: "8px",
              marginBottom: "8px",
              borderBottom: `1px solid ${COREWAVE_EMAIL_COLORS.border}`,
            }}
          >
            <Column style={{ width: "70%" }}>
              <Text
                style={{
                  margin: 0,
                  fontSize: "13px",
                  fontWeight: 600,
                  color: COREWAVE_EMAIL_COLORS.graphite,
                }}
              >
                {item.title}
              </Text>
              <Text
                style={{
                  margin: "2px 0 0 0",
                  fontSize: "11px",
                  color: COREWAVE_EMAIL_COLORS.textMuted,
                }}
              >
                {item.sku ? `SKU: ${item.sku} · ` : ""}Qty: {item.quantity}
              </Text>
            </Column>
            <Column style={{ width: "30%", textAlign: "right" }}>
              <Text
                style={{
                  margin: 0,
                  fontSize: "13px",
                  fontWeight: 700,
                  color: COREWAVE_EMAIL_COLORS.graphite,
                }}
              >
                {formatAud(item.unitPriceAud * item.quantity)}
              </Text>
            </Column>
          </Row>
        ))}

        <Row style={{ marginTop: "6px" }}>
          <Column>
            <Text style={{ margin: "2px 0", fontSize: "12px", color: COREWAVE_EMAIL_COLORS.textSecondary }}>
              Subtotal
            </Text>
          </Column>
          <Column style={{ textAlign: "right" }}>
            <Text style={{ margin: "2px 0", fontSize: "12px", color: COREWAVE_EMAIL_COLORS.graphite }}>
              {formatAud(subtotalAud)}
            </Text>
          </Column>
        </Row>
        <Row>
          <Column>
            <Text style={{ margin: "2px 0", fontSize: "12px", color: COREWAVE_EMAIL_COLORS.textSecondary }}>
              Shipping ({shippingMethod})
            </Text>
          </Column>
          <Column style={{ textAlign: "right" }}>
            <Text style={{ margin: "2px 0", fontSize: "12px", color: COREWAVE_EMAIL_COLORS.graphite }}>
              {shippingAud === 0 ? "Free" : formatAud(shippingAud)}
            </Text>
          </Column>
        </Row>
        <Row>
          <Column>
            <Text style={{ margin: "2px 0", fontSize: "12px", color: COREWAVE_EMAIL_COLORS.textSecondary }}>
              Includes 10% Australian GST
            </Text>
          </Column>
          <Column style={{ textAlign: "right" }}>
            <Text style={{ margin: "2px 0", fontSize: "12px", color: COREWAVE_EMAIL_COLORS.graphite }}>
              {formatAud(gstAud)}
            </Text>
          </Column>
        </Row>
        <Hr style={{ borderColor: COREWAVE_EMAIL_COLORS.border, margin: "10px 0" }} />
        <Row>
          <Column>
            <Text style={{ margin: 0, fontSize: "14px", fontWeight: 700, color: COREWAVE_EMAIL_COLORS.graphite }}>
              Total Paid (AUD)
            </Text>
          </Column>
          <Column style={{ textAlign: "right" }}>
            <Text style={{ margin: 0, fontSize: "15px", fontWeight: 800, color: COREWAVE_EMAIL_COLORS.blue }}>
              {formatAud(totalAud)}
            </Text>
          </Column>
        </Row>
        {shippingAddressLines && shippingAddressLines.length > 0 && (
          <>
            <Hr style={{ borderColor: COREWAVE_EMAIL_COLORS.border, margin: "12px 0" }} />
            <Text
              style={{
                margin: "0 0 4px 0",
                fontSize: "11px",
                fontWeight: 700,
                textTransform: "uppercase",
                letterSpacing: "0.1em",
                color: COREWAVE_EMAIL_COLORS.textMuted,
              }}
            >
              Delivery Address
            </Text>
            {shippingAddressLines.map((line, i) => (
              <Text
                key={`${line}-${i}`}
                style={{
                  margin: "1px 0",
                  fontSize: "12px",
                  lineHeight: "18px",
                  color: COREWAVE_EMAIL_COLORS.graphite,
                }}
              >
                {line}
              </Text>
            ))}
          </>
        )}
      </Section>

      <Button
        href={orderUrl}
        style={{
          backgroundColor: COREWAVE_EMAIL_COLORS.blue,
          color: "#FFFFFF",
          fontSize: "13px",
          fontWeight: 700,
          textDecoration: "none",
          padding: "12px 22px",
          borderRadius: "8px",
          display: "inline-block",
        }}
      >
        View Order &amp; Tax Invoice
      </Button>
    </CoreWaveEmailLayout>
  );
}
