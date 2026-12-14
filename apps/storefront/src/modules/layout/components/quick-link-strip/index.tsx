import LocalizedClientLink from "@/modules/common/components/localized-client-link"

export const QUICK_STRIP_LINKS = [
  { label: "Combo Deals", href: "/collections/combo-deals" },
  { label: "CoreFest Gift Guide", href: "/deals" },
  { label: "Gaming PCs", href: "/categories/gaming-pcs" },
  { label: "Promo Deals", href: "/deals#campaigns" },
  { label: "New Arrivals", href: "/collections/new-arrivals" },
  { label: "Business", href: "/business" },
] as const

export default function QuickLinkStrip() {
  return (
    <nav
      aria-label="Quick store promotions"
      data-testid="quick-link-strip"
      className="hidden small:block bg-surface-page border-b border-border-subtle"
    >
      <div className="content-container flex items-center justify-between gap-6 h-10 overflow-x-auto no-scrollbar">
        <div className="flex items-center gap-5">
          {QUICK_STRIP_LINKS.map((item) => (
            <LocalizedClientLink
              key={item.label}
              href={item.href}
              className="group relative inline-flex h-10 items-center text-xs font-medium text-text-secondary hover:text-corewave-graphite transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus rounded"
            >
              <span>{item.label}</span>
              <span
                aria-hidden="true"
                className="pointer-events-none absolute bottom-0 left-0 right-0 h-0.5 origin-left scale-x-0 bg-corewave-cyan transition-transform duration-200 group-hover:scale-x-100 motion-reduce:transition-none"
              />
            </LocalizedClientLink>
          ))}
        </div>

        <LocalizedClientLink
          href="/compare"
          className="text-xs font-mono font-semibold text-corewave-blue hover:text-corewave-cyan-hover whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus rounded"
        >
          Compare Hardware →
        </LocalizedClientLink>
      </div>
    </nav>
  )
}
