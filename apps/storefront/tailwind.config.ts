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
        corewave: {
          graphite: "var(--cw-graphite)",
          navy: "var(--cw-navy)",
          slate: "var(--cw-slate)",
          cyan: {
            DEFAULT: "var(--cw-cyan)",
            hover: "var(--cw-cyan-hover)",
            soft: "var(--cw-cyan-soft)",
          },
          blue: {
            DEFAULT: "var(--cw-blue)",
            hover: "var(--cw-blue-hover)",
            soft: "var(--cw-blue-soft)",
          },
        },
        surface: {
          page: "var(--cw-bg-page)",
          subtle: "var(--cw-bg-subtle)",
          muted: "var(--cw-bg-muted)",
          glass: "rgba(255, 255, 255, 0.85)",
          "glass-dark": "rgba(17, 24, 39, 0.88)",
        },
        border: {
          subtle: "var(--cw-border-subtle)",
          strong: "var(--cw-border-strong)",
          focus: "var(--cw-blue)",
        },
        status: {
          stock: "#047857",
          "stock-bg": "#ECFDF5",
          supplier: "#B45309",
          "supplier-bg": "#FFFBEB",
          oos: "#B91C1C",
          "oos-bg": "#FEF2F2",
        },
        text: {
          primary: "#111827",
          secondary: "#374151",
          muted: "#4B5563",
        },
      },
      fontFamily: {
        sans: ["var(--font-geist-sans)", "system-ui", "sans-serif"],
        mono: ["var(--font-geist-mono)", "ui-monospace", "monospace"],
      },
      fontSize: {
        "display-xl": [
          "3rem",
          { lineHeight: "1.08", letterSpacing: "-0.025em", fontWeight: "700" },
        ],
        "display-lg": [
          "2.25rem",
          { lineHeight: "1.12", letterSpacing: "-0.02em", fontWeight: "700" },
        ],
        "heading-md": [
          "1.5rem",
          { lineHeight: "1.25", letterSpacing: "-0.015em", fontWeight: "600" },
        ],
        "spec-label": [
          "0.75rem",
          { lineHeight: "1.35", letterSpacing: "0.02em", fontWeight: "500" },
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
        card: "0.75rem",
        control: "0.5rem",
      },
      boxShadow: {
        "card-rest": "0 1px 2px 0 rgba(17, 24, 39, 0.05)",
        "card-hover":
          "0 10px 24px -6px rgba(17, 24, 39, 0.12), 0 4px 10px -4px rgba(6, 182, 212, 0.10)",
        "header-sticky": "0 4px 20px -2px rgba(17, 24, 39, 0.08)",
        drawer: "-12px 0 32px -4px rgba(17, 24, 39, 0.18)",
      },
      backdropBlur: {
        header: "12px",
      },
      transitionDuration: {
        micro: "150ms",
        ui: "220ms",
        section: "400ms",
        hero: "550ms",
      },
      transitionTimingFunction: {
        standard: "cubic-bezier(0.22, 1, 0.36, 1)",
        snappy: "cubic-bezier(0.2, 0, 0, 1)",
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
