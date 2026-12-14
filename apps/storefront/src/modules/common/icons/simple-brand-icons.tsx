import React from "react"

export function SimpleSocialIcon({
  network,
  className = "w-4 h-4",
}: {
  network: "facebook" | "instagram" | "youtube" | "x" | "linkedin"
  className?: string
}) {
  switch (network) {
    case "facebook":
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
          <path d="M9.101 23.691v-7.98H6.627v-3.667h2.474v-1.58c0-4.085 1.848-5.978 5.858-5.978.401 0 .955.042 1.468.103a8.68 8.68 0 0 1 1.141.195v3.325a8.623 8.623 0 0 0-.653-.036 26.805 26.805 0 0 0-.733-.009c-.707 0-1.259.096-1.675.309a1.686 1.686 0 0 0-.679.622c-.258.42-.374.995-.374 1.752v1.297h3.919l-.386 2.103-.287 1.564h-3.246v8.245C19.396 23.238 24 18.179 24 12.044c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.628 3.874 10.35 9.101 11.647Z" />
        </svg>
      )
    case "instagram":
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
          <path d="M7.03.084c-1.277.06-2.149.264-2.91.563a5.874 5.874 0 0 0-2.124 1.388 5.878 5.878 0 0 0-1.38 2.127C.321 4.926.12 5.8.064 7.076.008 8.354-.005 8.764.001 12.023s.021 3.667.083 4.947c.061 1.277.264 2.149.563 2.911.308.789.72 1.457 1.388 2.123a5.872 5.872 0 0 0 2.129 1.38c.763.295 1.636.496 2.913.552 1.278.056 1.689.069 4.947.063 3.257-.007 3.668-.021 4.947-.082 1.28-.06 2.147-.265 2.91-.563a5.881 5.881 0 0 0 2.123-1.388 5.881 5.881 0 0 0 1.38-2.129c.295-.763.496-1.636.551-2.912.056-1.28.07-1.69.063-4.948-.006-3.258-.02-3.667-.081-4.947-.06-1.28-.264-2.148-.564-2.911a5.892 5.892 0 0 0-1.387-2.123 5.857 5.857 0 0 0-2.128-1.38C19.074.322 18.202.12 16.924.066 15.647.009 15.236-.006 11.977 0S8.31.021 7.03.084Zm.14 21.693c-1.17-.05-1.805-.245-2.228-.408a3.736 3.736 0 0 1-1.382-.895 3.695 3.695 0 0 1-.9-1.378c-.165-.423-.363-1.058-.417-2.228-.06-1.264-.072-1.644-.08-4.848-.006-3.204.006-3.583.061-4.848.05-1.169.246-1.805.408-2.228.216-.561.477-.96.895-1.382a3.705 3.705 0 0 1 1.379-.9c.423-.165 1.057-.361 2.227-.417 1.265-.06 1.644-.072 4.848-.08 3.203-.006 3.583.006 4.85.062 1.168.05 1.804.244 2.227.408.56.216.96.475 1.382.895.421.42.681.817.9 1.378.165.422.362 1.056.417 2.227.06 1.265.074 1.645.08 4.848.005 3.203-.006 3.583-.061 4.848-.051 1.17-.245 1.805-.408 2.23-.216.56-.477.96-.896 1.38a3.705 3.705 0 0 1-1.378.9c-.422.165-1.058.362-2.226.418-1.266.06-1.645.072-4.85.079-3.204.007-3.582-.006-4.848-.06Zm9.713-16.162a1.44 1.44 0 1 0 1.437-1.442 1.44 1.44 0 0 0-1.437 1.442ZM5.839 12.012a6.161 6.161 0 1 0 12.323-.024 6.162 6.162 0 0 0-12.323.024ZM8 12.008A4 4 0 1 1 12.008 16 4 4 0 0 1 8 12.008Z" />
        </svg>
      )
    case "youtube":
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
          <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
        </svg>
      )
    case "x":
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
          <path d="M18.901 1.153h3.68l-8.04 9.19L24 22.846h-7.406l-5.8-7.584-6.638 7.584H.474l8.6-9.83L0 1.154h7.594l5.243 6.932ZM17.61 20.644h2.039L6.486 3.24H4.298Z" />
        </svg>
      )
    case "linkedin":
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
          <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 0 1-2.063-2.065 2.064 2.064 0 1 1 2.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" />
        </svg>
      )
  }
}

export type PaymentBadgeId =
  | "visa"
  | "mastercard"
  | "amex"
  | "paypal"
  | "apple-pay"
  | "google-pay"

export const PAYMENT_BADGES: Array<{
  id: PaymentBadgeId
  label: string
}> = [
  { id: "visa", label: "Visa" },
  { id: "mastercard", label: "Mastercard" },
  { id: "amex", label: "American Express" },
  { id: "paypal", label: "PayPal" },
  { id: "apple-pay", label: "Apple Pay" },
  { id: "google-pay", label: "Google Pay" },
]

export function PaymentBrandMark({
  id,
  className = "h-5 w-auto",
}: {
  id: PaymentBadgeId
  className?: string
}) {
  switch (id) {
    case "visa":
      return (
        <svg viewBox="0 0 64 20" className={className} aria-hidden="true">
          <text
            x="32"
            y="15"
            textAnchor="middle"
            fill="#FFFFFF"
            fontFamily="system-ui, -apple-system, sans-serif"
            fontStyle="italic"
            fontWeight="800"
            fontSize="14"
            letterSpacing="1.5"
          >
            VISA
          </text>
          <path d="M5 4h8l-2 3.5H3.5L5 4Z" fill="#F7B600" />
        </svg>
      )
    case "mastercard":
      return (
        <svg viewBox="0 0 44 24" className={className} aria-hidden="true">
          <circle cx="15" cy="12" r="8" fill="#EB001B" />
          <circle cx="27" cy="12" r="8" fill="#F79E1B" />
          <path
            d="M21 5.75a8 8 0 0 1 0 12.5 8 8 0 0 1 0-12.5Z"
            fill="#FF5F00"
          />
        </svg>
      )
    case "amex":
      return (
        <svg viewBox="0 0 56 20" className={className} aria-hidden="true">
          <rect x="0" y="1" width="56" height="18" rx="3" fill="#016FD0" />
          <text
            x="28"
            y="14"
            textAnchor="middle"
            fill="#FFFFFF"
            fontFamily="system-ui, -apple-system, sans-serif"
            fontWeight="700"
            fontSize="10"
            letterSpacing="1"
          >
            AMEX
          </text>
        </svg>
      )
    case "paypal":
      return (
        <svg viewBox="0 0 74 20" className={className} aria-hidden="true">
          <path
            d="M7.2 3h4.5c2.2 0 3.6 1 3.3 3.1-.3 2.5-2 3.8-4.5 3.8H9.2L8.4 15H5.5L7.2 3Z"
            fill="#0079C1"
          />
          <path
            d="M10.4 6h4c2 0 3.2.9 2.9 2.8-.3 2.2-1.8 3.4-4 3.4h-1.2L11.4 17H8.8l1.6-11Z"
            fill="#00457C"
          />
          <text
            x="45"
            y="14"
            textAnchor="middle"
            fill="#FFFFFF"
            fontFamily="system-ui, -apple-system, sans-serif"
            fontWeight="700"
            fontSize="11"
          >
            PayPal
          </text>
        </svg>
      )
    case "apple-pay":
      return (
        <svg viewBox="0 0 66 20" className={className} aria-hidden="true">
          <path
            d="M15.4 6.1c.6-.7 1-1.7.9-2.7-.9 0-2 .6-2.6 1.3-.5.6-1 1.6-.9 2.6 1 .1 2-.5 2.6-1.2Zm.8 1.5c-1.4-.1-2.6.8-3.3.8-.7 0-1.7-.7-2.8-.7-1.5 0-2.8.9-3.6 2.2-1.5 2.7-.4 6.6 1.1 8.8.7 1.1 1.6 2.2 2.7 2.2 1.1 0 1.5-.7 2.8-.7 1.3 0 1.7.7 2.8.7 1.2 0 1.9-1 2.7-2.1.8-1.2 1.2-2.4 1.2-2.5 0-.1-2.3-.9-2.3-3.5 0-2.2 1.8-3.2 1.9-3.3-1-1.5-2.6-1.7-3.2-1.7Z"
            transform="translate(0 -1.5) scale(0.85)"
            fill="#FFFFFF"
          />
          <text
            x="40"
            y="14"
            textAnchor="middle"
            fill="#FFFFFF"
            fontFamily="system-ui, -apple-system, sans-serif"
            fontWeight="600"
            fontSize="12"
          >
            Pay
          </text>
        </svg>
      )
    case "google-pay":
      return (
        <svg viewBox="0 0 64 20" className={className} aria-hidden="true">
          <path
            d="M17.64 10.2c0-.57-.05-1.12-.15-1.64H10v3.1h4.29a3.66 3.66 0 0 1-1.59 2.4v2h2.57c1.5-1.39 2.37-3.43 2.37-5.86Z"
            fill="#4285F4"
          />
          <path
            d="M10 18c2.16 0 3.97-.72 5.29-1.94l-2.57-2c-.72.48-1.64.77-2.72.77-2.09 0-3.86-1.41-4.49-3.31H2.85v2.06A7.99 7.99 0 0 0 10 18Z"
            fill="#34A853"
          />
          <path
            d="M5.51 11.52A4.8 4.8 0 0 1 5.26 10c0-.53.09-1.04.25-1.52V6.42H2.85A7.99 7.99 0 0 0 2 10c0 1.29.31 2.51.85 3.58l2.66-2.06Z"
            fill="#FBBC05"
          />
          <path
            d="M10 5.17c1.18 0 2.23.41 3.06 1.2l2.3-2.3C13.96 2.79 12.15 2 10 2a7.99 7.99 0 0 0-7.15 4.42l2.66 2.06c.63-1.9 2.4-3.31 4.49-3.31Z"
            fill="#EA4335"
          />
          <text
            x="40"
            y="14"
            textAnchor="middle"
            fill="#FFFFFF"
            fontFamily="system-ui, -apple-system, sans-serif"
            fontWeight="600"
            fontSize="12"
          >
            Pay
          </text>
        </svg>
      )
  }
}
