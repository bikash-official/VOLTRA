import { Button, Section, Text } from "@react-email/components";
import * as React from "react";
import {
  COREWAVE_EMAIL_COLORS,
  CoreWaveEmailLayout,
} from "./corewave-email-layout";

export interface RmaUpdateEmailProps {
  customerName: string;
  rmaNumber: string;
  orderNumber: string;
  statusLabel: string;
  productTitle: string;
  serialNumber?: string | null;
  technicianNote: string;
  nextStepInstruction: string;
  rmaPortalUrl: string;
}

export function RmaUpdateEmail({
  customerName,
  rmaNumber,
  orderNumber,
  statusLabel,
  productTitle,
  serialNumber,
  technicianNote,
  nextStepInstruction,
  rmaPortalUrl,
}: RmaUpdateEmailProps) {
  return (
    <CoreWaveEmailLayout
      preview={`CoreWave RMA #${rmaNumber} status updated: ${statusLabel}`}
      eyebrow={`After-Sales & RMA · #${rmaNumber}`}
      heading={`Update on your return authorisation (${statusLabel})`}
    >
      <Text
        style={{
          margin: "0 0 16px 0",
          fontSize: "14px",
          lineHeight: "22px",
          color: COREWAVE_EMAIL_COLORS.textSecondary,
        }}
      >
        Hi {customerName}, our Sydney RMA and warranty team has updated claim{" "}
        <strong>#{rmaNumber}</strong> for order <strong>#{orderNumber}</strong>.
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
        <Text
          style={{
            margin: "0 0 8px 0",
            fontSize: "12px",
            fontWeight: 700,
            textTransform: "uppercase",
            letterSpacing: "0.12em",
            color: COREWAVE_EMAIL_COLORS.blue,
          }}
        >
          Current Status: {statusLabel}
        </Text>
        <Text
          style={{
            margin: "0 0 6px 0",
            fontSize: "14px",
            fontWeight: 700,
            color: COREWAVE_EMAIL_COLORS.graphite,
          }}
        >
          {productTitle}
        </Text>
        {serialNumber && (
          <Text
            style={{
              margin: "0 0 10px 0",
              fontSize: "12px",
              fontFamily: "monospace",
              color: COREWAVE_EMAIL_COLORS.textMuted,
            }}
          >
            Serial: {serialNumber}
          </Text>
        )}
        <Text
          style={{
            margin: "0 0 10px 0",
            fontSize: "13px",
            lineHeight: "20px",
            color: COREWAVE_EMAIL_COLORS.textSecondary,
          }}
        >
          <strong>Technician Note:</strong> {technicianNote}
        </Text>
        <Text
          style={{
            margin: 0,
            fontSize: "13px",
            lineHeight: "20px",
            color: COREWAVE_EMAIL_COLORS.graphite,
          }}
        >
          <strong>Next Step:</strong> {nextStepInstruction}
        </Text>
      </Section>

      <Button
        href={rmaPortalUrl}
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
        View RMA Claim Status
      </Button>
    </CoreWaveEmailLayout>
  );
}
