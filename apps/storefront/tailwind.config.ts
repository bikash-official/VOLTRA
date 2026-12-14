import type { Config } from "tailwindcss"

const config: Config = {
  darkMode: "class",
  presets: [require("@medusajs/ui-preset")],
  content: [
    "./src/app/**/*.{js,ts,jsx,tsx}",
    "./src/pages/**/*.{js,ts,jsx,tsx}",
    "./src/components/**/*.{js,ts,jsx,tsx}",
    "./src/modules/**/*.{js,ts,jsx,tsx}",
    "./src/lib/**/*.{js,ts,jsx,tsx}",
    "./node_modules/@medusajs/ui/dist/**/*.{js,jsx,ts,tsx}",
    "../../node_modules/@medusajs/ui/dist/**/*.{js,jsx,ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        voltra: {
          black: "rgb(var(--vt-black-rgb) / <alpha-value>)",
          dark: "rgb(var(--vt-near-black-rgb) / <alpha-value>)",
          elevated: "rgb(var(--vt-elevated-rgb) / <alpha-value>)",
          card: "rgb(var(--vt-card-dark-rgb) / <alpha-value>)",
          "muted-dark": "rgb(var(--vt-muted-dark-rgb) / <alpha-value>)",
          cyan: {
            DEFAULT: "rgb(var(--vt-cyan-rgb) / <alpha-value>)",
            hover: "rgb(var(--vt-cyan-hover-rgb) / <alpha-value>)",
            "soft-dark": "rgb(var(--vt-cyan-soft-dark-rgb) / <alpha-value>)",
            soft: "rgb(var(--vt-cyan-soft-light-rgb) / <alpha-value>)",
            text: "rgb(var(--vt-cyan-text-rgb) / <alpha-value>)",
          },
        },
        surface: {
          page: "rgb(var(--vt-bg-page-rgb) / <alpha-value>)",
          subtle: "rgb(var(--vt-bg-subtle-rgb) / <alpha-value>)",
          muted: "rgb(var(--vt-bg-muted-rgb) / <alpha-value>)",
          glass: "rgba(0, 0, 0, 0.86)",
          "glass-dark": "rgba(10, 10, 10, 0.92)",
        },
        border: {
          subtle: "rgb(var(--vt-border-subtle-rgb) / <alpha-value>)",
          strong: "rgb(var(--vt-border-strong-rgb) / <alpha-value>)",
          focus: "rgb(var(--vt-cyan-rgb) / <alpha-value>)",
        },
        status: {
          stock: "#006B38",
          "stock-bright": "#00E676",
          "stock-bg": "#ECFDF5",
          supplier: "#9A5B00",
          "supplier-bright": "#FFB300",
          "supplier-bg": "#FFFBEB",
          oos: "#B91C1C",
          "oos-bright": "#FF1744",
          "oos-bg": "#FEF2F2",
        },
        text: {
          primary: "#0A0A0A",
          secondary: "#374151",
          muted: "#4B5563",
        },
      },
      fontFamily: {
        display: ["var(--font-voltra-display)", "var(--font-geist-sans)", "system-ui", "sans-serif"],
        sans: ["var(--font-geist-sans)", "system-ui", "sans-serif"],
        mono: ["var(--font-geist-mono)", "ui-monospace", "monospace"],
      },
      fontSize: {
        "display-xl": [
          "3rem",
          { lineHeight: "1.06", letterSpacing: "-0.02em", fontWeight: "700" },
        ],
        "display-lg": [
          "2.25rem",
          { lineHeight: "1.1", letterSpacing: "-0.02em", fontWeight: "700" },
        ],
        "heading-md": [
          "1.5rem",
          { lineHeight: "1.22", letterSpacing: "-0.015em", fontWeight: "600" },
        ],
        "heading-sm": [
          "1.25rem",
          { lineHeight: "1.25", letterSpacing: "-0.01em", fontWeight: "600" },
        ],
        "spec-label": [
          "0.75rem",
          { lineHeight: "1.35", letterSpacing: "0.08em", fontWeight: "500" },
        ],
      },
      maxWidth: {
        "8xl": "100rem",
        store: "90rem",
      },
      screens: {
        "2xsmall": "320px",
        mobile: "375px",
        xsmall: "512px",
        tablet: "768px",
        small: "1024px",
        medium: "1280px",
        large: "1440px",
        xlarge: "1680px",
        "2xlarge": "1920px",
      },
      spacing: {
        "grid-1": "0.5rem",
        "grid-2": "1rem",
        "grid-3": "1.5rem",
        "grid-4": "2rem",
        "grid-6": "3rem",
        "grid-8": "4rem",
        "grid-12": "6rem",
      },
      borderRadius: {
        card: "0.5rem",
        control: "0.5rem",
      },
      boxShadow: {
        "card-rest": "0 1px 2px 0 rgba(10, 10, 10, 0.06)",
        "card-hover":
          "0 0 0 1px #00E5FF, 0 0 24px rgba(0, 229, 255, 0.35)",
        "cyan-glow": "0 0 0 1px #00E5FF, 0 0 24px rgba(0, 229, 255, 0.35)",
        "header-sticky": "0 4px 24px -2px rgba(0, 0, 0, 0.45)",
        drawer: "-12px 0 32px -4px rgba(0, 0, 0, 0.32)",
      },
      backdropBlur: {
        header: "12px",
      },
      transitionDuration: {
        micro: "120ms",
        ui: "180ms",
        section: "320ms",
        hero: "450ms",
      },
      transitionTimingFunction: {
        standard: "cubic-bezier(0.16, 1, 0.3, 1)",
        snappy: "cubic-bezier(0.2, 0.8, 0.2, 1)",
        "voltra-snap": "cubic-bezier(0.2, 0.8, 0.2, 1)",
      },
      keyframes: {
        "accordion-open": {
          from: { height: "0px" },
          to: { height: "var(--radix-accordion-content-height)" },
        },
        "accordion-close": {
          from: { height: "var(--radix-accordion-content-height)" },
          to: { height: "0px" },
        },
        shimmer: {
          "0%": { backgroundPosition: "-200% 0" },
          "100%": { backgroundPosition: "200% 0" },
        },
      },
      animation: {
        "accordion-open":
          "accordion-open 0.25s cubic-bezier(0.22, 1, 0.36, 1)",
        "accordion-close":
          "accordion-close 0.22s cubic-bezier(0.22, 1, 0.36, 1)",
        shimmer: "shimmer 1.6s linear infinite",
      },
    },
  },
}

export default config
