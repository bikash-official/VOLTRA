import { Button, Column, Hr, Row, Section, Text } from "@react-email/components";
import * as React from "react";
import {
  COREWAVE_EMAIL_COLORS,
  CoreWaveEmailLayout,
  formatAud,
} from "./corewave-email-layout";

export interface QuoteApprovalEmailProps {
  recipientName: string;
  companyName: string;
  quoteNumber: string;
  approvedByName: string;
  itemCount: number;
  subtotalExclGstAud: number;
  gstAud: number;
  totalInclGstAud: number;
  validUntilAu: string;
  spendingLimitNote?: string;
  quoteUrl: string;
}

export function QuoteApprovalEmail({
  recipientName,
  companyName,
  quoteNumber,
  approvedByName,
  itemCount,
  subtotalExclGstAud,
  gstAud,
  totalInclGstAud,
  validUntilAu,
  spendingLimitNote,
  quoteUrl,
}: QuoteApprovalEmailProps) {
  return (
    <CoreWaveEmailLayout
      preview={`CoreWave B2B Quote #${quoteNumber} approved for ${companyName} (${formatAud(totalInclGstAud)} AUD)`}
      eyebrow={`B2B Quote Approved · #${quoteNumber}`}
      heading={`Your corporate quote is ready to convert, ${recipientName}.`}
    >
      <Text
        style={{
          margin: "0 0 16px 0",
          fontSize: "14px",
          lineHeight: "22px",
          color: COREWAVE_EMAIL_COLORS.textSecondary,
        }}
      >
        Quote <strong>#{quoteNumber}</strong> for <strong>{companyName}</strong>{" "}
        ({itemCount} {itemCount === 1 ? "line item" : "line items"}) has been
        authorised by <strong>{approvedByName}</strong> and is locked in AUD
        until <strong>{validUntilAu}</strong>.
      </Text>

      <Section
        style={{
          backgroundColor: COREWAVE_EMAIL_COLORS.subtleBg,
          border: `1px solid ${COREWAVE_EMAIL_COLORS.border}`,
          borderRadius: "8px",
          padding: "16px",
          marginBottom: "18px",
        }}
      >
        <Row>
          <Column>
            <Text style={{ margin: "2px 0", fontSize: "12px", color: COREWAVE_EMAIL_COLORS.textSecondary }}>
              Subtotal (Excl. GST)
            </Text>
          </Column>
          <Column style={{ textAlign: "right" }}>
            <Text style={{ margin: "2px 0", fontSize: "12px", color: COREWAVE_EMAIL_COLORS.graphite }}>
              {formatAud(subtotalExclGstAud)}
            </Text>
          </Column>
        </Row>
        <Row>
          <Column>
            <Text style={{ margin: "2px 0", fontSize: "12px", color: COREWAVE_EMAIL_COLORS.textSecondary }}>
              Australian GST (10%)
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
              Authorised Quote Total (AUD Incl. GST)
            </Text>
          </Column>
          <Column style={{ textAlign: "right" }}>
            <Text style={{ margin: 0, fontSize: "15px", fontWeight: 800, color: COREWAVE_EMAIL_COLORS.blue }}>
              {formatAud(totalInclGstAud)}
            </Text>
          </Column>
        </Row>
        {spendingLimitNote && (
          <Text
            style={{
              margin: "12px 0 0 0",
              fontSize: "12px",
              color: COREWAVE_EMAIL_COLORS.textMuted,
            }}
          >
            {spendingLimitNote}
          </Text>
        )}
      </Section>

      <Button
        href={quoteUrl}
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
        Review &amp; Convert Quote to Order
      </Button>
    </CoreWaveEmailLayout>
  );
}
