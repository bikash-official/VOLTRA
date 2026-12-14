import LocalizedClientLink from "@/modules/common/components/localized-client-link"
import LogoIcon from "@/modules/common/icons/logo"
import CoreWaveFooterBadge from "@/modules/layout/components/corewave-footer-badge"
import { ArrowLeft, ShieldCheck } from "@medusajs/icons"

export default function CheckoutLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <div className="w-full bg-surface-subtle min-h-screen flex flex-col">
      <header className="sticky top-0 z-30 h-16 bg-surface-glass backdrop-blur-header border-b border-border-subtle">
        <nav
          aria-label="Checkout navigation"
          className="flex h-full items-center content-container justify-between gap-4"
        >
          <LocalizedClientLink
            className="flex items-center gap-2.5 w-fit rounded-control focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
            href="/"
          >
            <LogoIcon />
            <span className="flex flex-col leading-none">
              <span className="text-sm mobile:text-base font-bold tracking-tight text-corewave-graphite">
                CoreWave
              </span>
              <span className="font-mono text-[9px] uppercase tracking-[0.16em] text-corewave-cyan-hover font-semibold">
                Commerce AU · Checkout
              </span>
            </span>
          </LocalizedClientLink>

          <div className="flex items-center gap-3 small:gap-5">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-status-stock/20 bg-status-stock-bg px-3 py-1 text-xs font-medium text-status-stock">
              <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="hidden mobile:inline">Secure Local Checkout</span>
              <span className="mobile:hidden">Secure</span>
            </span>
            <LocalizedClientLink
              href="/cart"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-text-secondary hover:text-corewave-graphite rounded-control px-2 py-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
            >
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Return to Cart</span>
            </LocalizedClientLink>
          </div>
        </nav>
      </header>

      <div
        className="relative flex-1 bg-surface-subtle"
        data-testid="checkout-container"
      >
        {children}
      </div>

      <footer className="py-5 border-t border-border-subtle bg-surface-page w-full flex flex-col sm:flex-row items-center justify-center gap-3 text-xs text-text-muted">
        <span>CoreWave Commerce Australia · Localhost Sandbox</span>
        <span className="hidden sm:inline" aria-hidden="true">
          ·
        </span>
        <CoreWaveFooterBadge />
      </footer>
    </div>
  )
}
