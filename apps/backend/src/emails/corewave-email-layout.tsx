import {
  Body,
  Container,
  Head,
  Hr,
  Html,
  Preview,
  Section,
  Text,
} from "@react-email/components";
import * as React from "react";

export interface CoreWaveEmailLayoutProps {
  preview: string;
  eyebrow: string;
  heading: string;
  children: React.ReactNode;
}

export const COREWAVE_EMAIL_COLORS = {
  navy: "#0F172A",
  graphite: "#111827",
  slate: "#1E293B",
  cyan: "#06B6D4",
  cyanLight: "#22D3EE",
  blue: "#2563EB",
  pageBg: "#F3F4F6",
  cardBg: "#FFFFFF",
  subtleBg: "#F9FAFB",
  border: "#E5E7EB",
  textPrimary: "#111827",
  textSecondary: "#4B5563",
  textMuted: "#6B7280",
};

export function formatAud(amount: number): string {
  return new Intl.NumberFormat("en-AU", {
    style: "currency",
    currency: "AUD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

export function CoreWaveEmailLayout({
  preview,
  eyebrow,
  heading,
  children,
}: CoreWaveEmailLayoutProps) {
  return (
    <Html lang="en-AU">
      <Head />
      <Preview>{preview}</Preview>
      <Body
        style={{
          backgroundColor: COREWAVE_EMAIL_COLORS.pageBg,
          fontFamily:
            "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif",
          margin: 0,
          padding: "24px 12px",
          color: COREWAVE_EMAIL_COLORS.textPrimary,
        }}
      >
        <Container
          style={{
            maxWidth: "600px",
            margin: "0 auto",
            backgroundColor: COREWAVE_EMAIL_COLORS.cardBg,
            borderRadius: "12px",
            border: `1px solid ${COREWAVE_EMAIL_COLORS.border}`,
            overflow: "hidden",
          }}
        >
          {/* CoreWave Graphite / Navy Header */}
          <Section
            style={{
              backgroundColor: COREWAVE_EMAIL_COLORS.navy,
              padding: "24px 28px",
              borderBottom: `3px solid ${COREWAVE_EMAIL_COLORS.cyan}`,
            }}
          >
            <Text
              style={{
                margin: "0 0 12px 0",
                fontSize: "18px",
                fontWeight: 800,
                letterSpacing: "-0.02em",
                color: "#FFFFFF",
              }}
            >
              <span
                style={{
                  display: "inline-block",
                  width: "10px",
                  height: "10px",
                  borderRadius: "2px",
                  backgroundColor: COREWAVE_EMAIL_COLORS.cyan,
                  marginRight: "8px",
                }}
              />
              CoreWave Commerce{" "}
              <span
                style={{
                  fontSize: "11px",
                  fontWeight: 600,
                  letterSpacing: "0.14em",
                  textTransform: "uppercase",
                  color: COREWAVE_EMAIL_COLORS.cyanLight,
                }}
              >
                AUSTRALIA
              </span>
            </Text>

            <Text
              style={{
                margin: "0 0 6px 0",
                fontSize: "11px",
                fontWeight: 700,
                letterSpacing: "0.16em",
                textTransform: "uppercase",
                color: COREWAVE_EMAIL_COLORS.cyanLight,
              }}
            >
              {eyebrow}
            </Text>

            <Text
              style={{
                margin: 0,
                fontSize: "22px",
                fontWeight: 700,
                lineHeight: "28px",
                color: "#FFFFFF",
              }}
            >
              {heading}
            </Text>
          </Section>

          {/* Main Content */}
          <Section style={{ padding: "24px 28px" }}>{children}</Section>

          <Hr
            style={{
              borderColor: COREWAVE_EMAIL_COLORS.border,
              margin: "0 28px",
            }}
          />

          {/* Footer */}
          <Section style={{ padding: "18px 28px 24px 28px" }}>
            <Text
              style={{
                margin: "0 0 6px 0",
                fontSize: "12px",
                fontWeight: 600,
                color: COREWAVE_EMAIL_COLORS.graphite,
              }}
            >
              CoreWave Commerce Australia Pty Ltd · Technology. Performance. Possibility.
            </Text>
            <Text
              style={{
                margin: "0 0 6px 0",
                fontSize: "11px",
                lineHeight: "17px",
                color: COREWAVE_EMAIL_COLORS.textMuted,
              }}
            >
              Sydney Fulfilment Hub · Lidcombe NSW 2141 (Staging Placeholder) ·
              All prices displayed in AUD inclusive of 10% Australian GST where
              applicable.
            </Text>
            <Text
              style={{
                margin: 0,
                fontSize: "11px",
                lineHeight: "17px",
                color: COREWAVE_EMAIL_COLORS.textMuted,
              }}
            >
              Purchases come with guarantees that cannot be excluded under the
              Australian Consumer Law (ACL).
            </Text>
          </Section>
        </Container>
      </Body>
    </Html>
  );
}
