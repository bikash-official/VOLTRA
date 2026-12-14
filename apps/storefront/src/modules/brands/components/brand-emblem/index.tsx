const BRAND_ACCENTS = [
  { stroke: "#06B6D4", dot: "#3B82F6", ring: "rgba(6, 182, 212, 0.4)" },
  { stroke: "#38BDF8", dot: "#06B6D4", ring: "rgba(56, 189, 248, 0.4)" },
  { stroke: "#34D399", dot: "#06B6D4", ring: "rgba(52, 211, 153, 0.4)" },
  { stroke: "#818CF8", dot: "#22D3EE", ring: "rgba(129, 140, 248, 0.4)" },
  { stroke: "#FBBF24", dot: "#06B6D4", ring: "rgba(251, 191, 36, 0.4)" },
]

/**
 * Deterministic CoreWave wave mark tinted per hardware brand.
 */
export default function BrandEmblem({
  accentIndex = 0,
  size = "md",
}: {
  accentIndex?: number
  size?: "md" | "lg"
}) {
  const palette = BRAND_ACCENTS[accentIndex % BRAND_ACCENTS.length]
  const boxClass = size === "lg" ? "h-14 w-14 rounded-2xl" : "h-11 w-11 rounded-xl"
  const svgSize = size === "lg" ? 32 : 24

  return (
    <div
      className={`${boxClass} flex items-center justify-center bg-corewave-navy shrink-0 border shadow-sm`}
      style={{ borderColor: palette.ring }}
      aria-hidden="true"
    >
      <svg
        width={svgSize}
        height={svgSize}
        viewBox="0 0 28 28"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <path
          d="M5 14.5H9.2L11.5 8.5L14.8 19.5L17.4 11.8L19.4 14.5H22"
          stroke={palette.stroke}
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="22.8" cy="14.5" r="1.6" fill={palette.dot} />
      </svg>
    </div>
  )
}
