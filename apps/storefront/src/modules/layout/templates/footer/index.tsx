import { listCategories } from "@/lib/data/categories"
import CoreWaveFooterBadge from "@/modules/layout/components/corewave-footer-badge"
import NewsletterForm from "@/modules/layout/components/newsletter-form"
import LocalizedClientLink from "@/modules/common/components/localized-client-link"
import LogoIcon from "@/modules/common/icons/logo"
import {
  PAYMENT_BADGES,
  SimpleSocialIcon,
} from "@/modules/common/icons/simple-brand-icons"
import { Clock, MapPin } from "@medusajs/icons"

const SOCIAL_CHANNELS: Array<{
  network: "facebook" | "instagram" | "youtube" | "x" | "linkedin"
  label: string
}> = [
  { network: "facebook", label: "CoreWave Facebook" },
  { network: "instagram", label: "CoreWave Instagram" },
  { network: "youtube", label: "CoreWave YouTube" },
  { network: "x", label: "CoreWave X" },
  { network: "linkedin", label: "CoreWave LinkedIn" },
]

export default async function Footer() {
  const productCategories = await listCategories({
    offset: 0,
    limit: 6,
    fields: "id,name,handle,parent_category_id",
  }).catch(() => [])

  const topCategories = (productCategories ?? [])
    .filter((c) => !c.parent_category_id)
    .slice(0, 3)

  return (
    <footer
      className="relative overflow-hidden bg-corewave-navy text-slate-300 border-t border-slate-800 w-full"
      data-testid="site-footer"
    >
      <div className="content-container relative z-10 flex flex-col pt-12 small:pt-16 pb-8">
        {/* Main Brand + 5 Columns */}
        <div className="grid grid-cols-1 large:grid-cols-12 gap-10 pb-12 border-b border-slate-800">
          {/* Left Showroom / Brand Column */}
          <div className="large:col-span-3 flex flex-col gap-5">
            <LocalizedClientLink
              href="/"
              className="inline-flex items-center gap-2.5 w-fit rounded-control focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-corewave-cyan"
            >
              <LogoIcon />
              <span className="flex flex-col leading-none">
                <span className="text-base font-bold tracking-tight text-white">
                  CoreWave
                </span>
                <span className="font-mono text-[9px] uppercase tracking-[0.16em] text-corewave-cyan font-semibold">
                  Commerce Australia
                </span>
              </span>
            </LocalizedClientLink>

            <p className="text-xs text-slate-400 leading-relaxed max-w-xs">
              Technology. Performance. Possibility. Australian computer
              components, rule-checked custom workstations, and commercial IT
              fulfilment backed by Sydney Workshop QC.
            </p>

            <div className="flex flex-col gap-3 rounded-card border border-slate-800 bg-slate-900/60 p-4 text-xs">
              <div className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-corewave-cyan shrink-0 mt-0.5" />
                <div>
                  <div className="font-semibold text-white">
                    Sydney Development Warehouse
                  </div>
                  <div className="text-slate-400">
                    Unit 12, Lidcombe Technology Park NSW 2141 (Local Demo
                    Placeholder)
                  </div>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <Clock className="w-4 h-4 text-corewave-cyan shrink-0 mt-0.5" />
                <div>
                  <div className="font-semibold text-white">
                    Customer Service Hours
                  </div>
                  <div className="text-slate-400">
                    Mon–Fri: 9:00am – 5:30pm AEST · Sat: 10:00am – 4:00pm
                    (Demo)
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* 5 Columns */}
          <div className="large:col-span-9 grid grid-cols-2 sm:grid-cols-3 large:grid-cols-5 gap-8">
            {/* Col 1: Help */}
            <div className="flex flex-col gap-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-white">
                Help
              </h3>
              <ul className="flex flex-col gap-2 text-xs text-slate-300">
                <li>
                  <LocalizedClientLink
                    href="/faq"
                    className="hover:text-corewave-cyan transition-colors"
                  >
                    FAQ &amp; Help Centre
                  </LocalizedClientLink>
                </li>
                <li>
                  <LocalizedClientLink
                    href="/shipping"
                    className="hover:text-corewave-cyan transition-colors"
                  >
                    Shipping &amp; Delivery
                  </LocalizedClientLink>
                </li>
                <li>
                  <LocalizedClientLink
                    href="/shipping"
                    className="hover:text-corewave-cyan transition-colors"
                  >
                    Click &amp; Collect
                  </LocalizedClientLink>
                </li>
                <li>
                  <LocalizedClientLink
                    href="/warranty"
                    className="hover:text-corewave-cyan transition-colors"
                  >
                    Warranty &amp; ACL Rights
                  </LocalizedClientLink>
                </li>
                <li>
                  <LocalizedClientLink
                    href="/returns"
                    className="hover:text-corewave-cyan transition-colors"
                  >
                    Returns &amp; RMA Policy
                  </LocalizedClientLink>
                </li>
                <li>
                  <LocalizedClientLink
                    href="/contact"
                    className="hover:text-corewave-cyan transition-colors"
                  >
                    Contact Us
                  </LocalizedClientLink>
                </li>
              </ul>
            </div>

            {/* Col 2: My Account */}
            <div className="flex flex-col gap-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-white">
                My Account
              </h3>
              <ul className="flex flex-col gap-2 text-xs text-slate-300">
                <li>
                  <LocalizedClientLink
                    href="/account"
                    className="hover:text-corewave-cyan transition-colors"
                  >
                    Account Dashboard
                  </LocalizedClientLink>
                </li>
                <li>
                  <LocalizedClientLink
                    href="/account/orders"
                    className="hover:text-corewave-cyan transition-colors"
                  >
                    Order History
                  </LocalizedClientLink>
                </li>
                <li>
                  <LocalizedClientLink
                    href="/wishlist"
                    className="hover:text-corewave-cyan transition-colors"
                  >
                    Saved Wishlist
                  </LocalizedClientLink>
                </li>
                <li>
                  <LocalizedClientLink
                    href="/account/quotes"
                    className="hover:text-corewave-cyan transition-colors"
                  >
                    B2B Corporate Quotes
                  </LocalizedClientLink>
                </li>
                <li>
                  <LocalizedClientLink
                    href="/compare"
                    className="hover:text-corewave-cyan transition-colors"
                  >
                    Compare Hardware
                  </LocalizedClientLink>
                </li>
                <li>
                  <LocalizedClientLink
                    href="/cart"
                    className="hover:text-corewave-cyan transition-colors"
                  >
                    Shopping Cart
                  </LocalizedClientLink>
                </li>
              </ul>
            </div>

            {/* Col 3: About CoreWave */}
            <div className="flex flex-col gap-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-white">
                About CoreWave
              </h3>
              <ul className="flex flex-col gap-2 text-xs text-slate-300">
                <li>
                  <LocalizedClientLink
                    href="/about"
                    className="hover:text-corewave-cyan transition-colors"
                  >
                    About Us
                  </LocalizedClientLink>
                </li>
                <li>
                  <LocalizedClientLink
                    href="/business"
                    className="hover:text-corewave-cyan transition-colors"
                  >
                    CoreWave Business
                  </LocalizedClientLink>
                </li>
                <li>
                  <LocalizedClientLink
                    href="/careers"
                    className="hover:text-corewave-cyan transition-colors"
                  >
                    Careers
                  </LocalizedClientLink>
                </li>
                <li>
                  <LocalizedClientLink
                    href="/business#affiliates"
                    className="hover:text-corewave-cyan transition-colors"
                  >
                    Affiliate Partners
                  </LocalizedClientLink>
                </li>
                <li>
                  <LocalizedClientLink
                    href="/blog"
                    className="hover:text-corewave-cyan transition-colors"
                  >
                    CoreWave Tech Blog
                  </LocalizedClientLink>
                </li>
                <li>
                  <LocalizedClientLink
                    href="/guides"
                    className="hover:text-corewave-cyan transition-colors"
                  >
                    Hardware Buying Guides
                  </LocalizedClientLink>
                </li>
              </ul>
            </div>

            {/* Col 4: Products */}
            <div className="flex flex-col gap-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-white">
                Products
              </h3>
              <ul className="flex flex-col gap-2 text-xs text-slate-300">
                <li>
                  <LocalizedClientLink
                    href="/pc-builder"
                    className="hover:text-corewave-cyan transition-colors"
                  >
                    Custom PC Builder
                  </LocalizedClientLink>
                </li>
                <li>
                  <LocalizedClientLink
                    href="/deals"
                    className="hover:text-corewave-cyan transition-colors"
                  >
                    Deals &amp; Promotions
                  </LocalizedClientLink>
                </li>
                <li>
                  <LocalizedClientLink
                    href="/brands"
                    className="hover:text-corewave-cyan transition-colors"
                  >
                    All Brands &amp; Stores
                  </LocalizedClientLink>
                </li>
                <li>
                  <LocalizedClientLink
                    href="/store"
                    className="hover:text-corewave-cyan transition-colors"
                  >
                    All Hardware
                  </LocalizedClientLink>
                </li>
                {topCategories.map((cat) => (
                  <li key={cat.id}>
                    <LocalizedClientLink
                      href={`/categories/${cat.handle}`}
                      className="hover:text-corewave-cyan transition-colors"
                    >
                      {cat.name}
                    </LocalizedClientLink>
                  </li>
                ))}
              </ul>
            </div>

            {/* Col 5: Deal Alerts & Socials */}
            <div className="col-span-2 sm:col-span-3 large:col-span-1 flex flex-col gap-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-white">
                Deal Alerts
              </h3>
              <p className="text-xs text-slate-400">
                Get Flash Deal drops, Combo vouchers &amp; new GPU restocks.
              </p>
              <NewsletterForm />

              <div className="pt-2">
                <span className="sr-only">Follow CoreWave Commerce</span>
                <ul className="flex items-center gap-2">
                  {SOCIAL_CHANNELS.map(({ network, label }) => (
                    <li key={network}>
                      <LocalizedClientLink
                        href={`/contact?channel=${network}`}
                        aria-label={`${label} (Local Dev Demo)`}
                        title={label}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-slate-700 bg-slate-900/70 text-slate-300 transition-colors hover:border-corewave-cyan hover:text-corewave-cyan focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-corewave-cyan"
                      >
                        <SimpleSocialIcon network={network} className="w-3.5 h-3.5" />
                      </LocalizedClientLink>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>

        {/* Payment Badges Row */}
        <div
          className="flex flex-col small:flex-row items-start small:items-center justify-between gap-4 py-6 border-b border-slate-800/80"
          data-testid="footer-payment-badges"
        >
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mr-1">
              Supported Checkout Options
            </span>
            {PAYMENT_BADGES.map((badge) => (
              <span
                key={badge.id}
                title={`${badge.label} (Placeholder badge — Local Dev uses Pay by Invoice)`}
                className="inline-flex items-center rounded-control border border-slate-700 bg-slate-900 px-2.5 py-1 font-mono text-[10px] font-bold tracking-wider text-slate-200"
              >
                {badge.short}
              </span>
            ))}
          </div>
          <span className="text-[11px] text-slate-400">
            Pay by Invoice active for sandbox &amp; B2B checkout · Stripe card
            payments activate automatically once keys are loaded in Secrets
            Manager
          </span>
        </div>

        {/* Legal & Bottom Copyright Row */}
        <div className="flex flex-col small:flex-row items-start small:items-center justify-between gap-4 pt-6 text-xs text-slate-400">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span>
              © {new Date().getFullYear()} CoreWave Commerce Australia Pty Ltd.
            </span>
            <span aria-hidden="true" className="text-slate-600">
              ·
            </span>
            <span className="font-mono text-[11px]">
              ABN 00 000 000 000 (Dev Placeholder)
            </span>
            <span aria-hidden="true" className="text-slate-600">
              ·
            </span>
            <LocalizedClientLink
              href="/privacy"
              className="hover:text-corewave-cyan transition-colors"
            >
              Privacy Policy
            </LocalizedClientLink>
            <LocalizedClientLink
              href="/terms"
              className="hover:text-corewave-cyan transition-colors"
            >
              Terms &amp; Conditions
            </LocalizedClientLink>
          </div>
          <div className="text-slate-300">
            <CoreWaveFooterBadge />
          </div>
        </div>
      </div>

      {/* Giant Subtle COREWAVE Watermark */}
      <div
        aria-hidden="true"
        className="pointer-events-none select-none w-full overflow-hidden pt-2 pb-1 text-center"
      >
        <svg
          role="presentation"
          aria-hidden="true"
          viewBox="0 0 1200 170"
          className="mx-auto block w-full max-w-[1440px] h-auto max-h-[140px]"
        >
          <text
            x="50%"
            y="80%"
            textAnchor="middle"
            fill="rgba(255, 255, 255, 0.04)"
            fontFamily="var(--font-geist-sans), system-ui, sans-serif"
            fontWeight="900"
            fontSize="148"
            letterSpacing="24"
          >
            COREWAVE
          </text>
        </svg>
      </div>
    </footer>
  )
}
