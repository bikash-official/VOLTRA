import { listCategories } from "@/lib/data/categories"
import VoltraFooterBadge from "@/modules/layout/components/voltra-footer-badge"
import NewsletterForm from "@/modules/layout/components/newsletter-form"
import LocalizedClientLink from "@/modules/common/components/localized-client-link"
import LogoIcon from "@/modules/common/icons/logo"
import {
  PAYMENT_BADGES,
  PaymentBrandMark,
  SimpleSocialIcon,
} from "@/modules/common/icons/simple-brand-icons"
import { Clock, MapPin, Phone } from "@medusajs/icons"
import Image from "next/image"
import Link from "next/link"

const SOCIAL_CHANNELS: Array<{
  network: "facebook" | "instagram" | "youtube" | "x" | "linkedin"
  label: string
}> = [
  { network: "facebook", label: "VOLTRA Facebook" },
  { network: "instagram", label: "VOLTRA Instagram" },
  { network: "youtube", label: "VOLTRA YouTube" },
  { network: "x", label: "VOLTRA X" },
  { network: "linkedin", label: "VOLTRA LinkedIn" },
]

export default async function Footer({
  countryCode = "au",
}: {
  countryCode?: string
} = {}) {
  const activeCountry =
    countryCode && countryCode.toLowerCase() !== "app" ? countryCode : "au"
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
      className="relative overflow-x-clip bg-voltra-black text-slate-300 border-t border-voltra-cyan/25 w-full"
      data-testid="site-footer"
    >
      <div className="content-container relative z-10 flex flex-col pt-12 small:pt-16 pb-8">
        {/* Main Brand + 5 Columns */}
        <div className="grid grid-cols-1 large:grid-cols-12 gap-10 pb-12 border-b border-white/10">
          {/* Left Showroom / Brand Column */}
          <div className="large:col-span-3 flex flex-col gap-5">
            <Link
              href={`/${activeCountry}`}
              prefetch={true}
              className="inline-flex items-center gap-2.5 w-fit rounded-control focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-voltra-cyan"
              aria-label="VOLTRA Home"
            >
              <Image
                src="/voltra-logo.svg"
                alt="VOLTRA"
                width={150}
                height={27}
                unoptimized
                className="h-7 w-auto"
              />
            </Link>

            <p className="font-mono text-[11px] font-bold uppercase tracking-[0.16em] text-voltra-cyan">
              BUILD. PLAY. DOMINATE.
            </p>

            <p className="text-xs text-voltra-muted-dark leading-relaxed max-w-xs">
              Technology. Performance. Possibility. Australian gaming hardware,
              rule-checked custom workstations, and commercial IT fulfilment
              backed by Sydney Workshop QC.
            </p>

            <div className="flex flex-col gap-3 rounded-card border border-slate-800 bg-slate-900/60 p-4 text-xs">
              <div className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-voltra-cyan shrink-0 mt-0.5" />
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
                <Clock className="w-4 h-4 text-voltra-cyan shrink-0 mt-0.5" />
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
              <div className="flex items-start gap-2.5">
                <Phone className="w-4 h-4 text-voltra-cyan shrink-0 mt-0.5" />
                <div>
                  <div className="font-semibold text-white">
                    Sales &amp; Workshop Desk
                  </div>
                  <div className="text-slate-400 font-mono">
                    +61 2 8000 0000 (Dev Placeholder)
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* 5 Columns */}
          <div className="large:col-span-9 grid grid-cols-2 tablet:grid-cols-3 large:grid-cols-5 gap-8 items-start">
            {/* Col 1: Help */}
            <div className="flex flex-col gap-3">
              <h3 className="font-display text-xs font-semibold uppercase tracking-[0.08em] text-white">
                Help
              </h3>
              <ul className="flex flex-col gap-2 text-xs text-slate-300">
                <li>
                  <LocalizedClientLink
                    href="/faq"
                    className="hover:text-voltra-cyan transition-colors"
                  >
                    FAQ &amp; Help Centre
                  </LocalizedClientLink>
                </li>
                <li>
                  <LocalizedClientLink
                    href="/shipping"
                    className="hover:text-voltra-cyan transition-colors"
                  >
                    Shipping &amp; Delivery
                  </LocalizedClientLink>
                </li>
                <li>
                  <LocalizedClientLink
                    href="/shipping"
                    className="hover:text-voltra-cyan transition-colors"
                  >
                    Click &amp; Collect
                  </LocalizedClientLink>
                </li>
                <li>
                  <LocalizedClientLink
                    href="/warranty"
                    className="hover:text-voltra-cyan transition-colors"
                  >
                    Warranty &amp; ACL Rights
                  </LocalizedClientLink>
                </li>
                <li>
                  <LocalizedClientLink
                    href="/returns"
                    className="hover:text-voltra-cyan transition-colors"
                  >
                    Returns &amp; RMA Policy
                  </LocalizedClientLink>
                </li>
                <li>
                  <LocalizedClientLink
                    href="/contact"
                    className="hover:text-voltra-cyan transition-colors"
                  >
                    Contact Us
                  </LocalizedClientLink>
                </li>
              </ul>
            </div>

            {/* Col 2: My Account */}
            <div className="flex flex-col gap-3">
              <h3 className="font-display text-xs font-semibold uppercase tracking-[0.08em] text-white">
                My Account
              </h3>
              <ul className="flex flex-col gap-2 text-xs text-slate-300">
                <li>
                  <LocalizedClientLink
                    href="/account"
                    className="hover:text-voltra-cyan transition-colors"
                  >
                    Account Dashboard
                  </LocalizedClientLink>
                </li>
                <li>
                  <LocalizedClientLink
                    href="/account/orders"
                    className="hover:text-voltra-cyan transition-colors"
                  >
                    Order History
                  </LocalizedClientLink>
                </li>
                <li>
                  <LocalizedClientLink
                    href="/wishlist"
                    className="hover:text-voltra-cyan transition-colors"
                  >
                    Saved Wishlist
                  </LocalizedClientLink>
                </li>
                <li>
                  <LocalizedClientLink
                    href="/account/quotes"
                    className="hover:text-voltra-cyan transition-colors"
                  >
                    B2B Corporate Quotes
                  </LocalizedClientLink>
                </li>
                <li>
                  <LocalizedClientLink
                    href="/compare"
                    className="hover:text-voltra-cyan transition-colors"
                  >
                    Compare Hardware
                  </LocalizedClientLink>
                </li>
                <li>
                  <LocalizedClientLink
                    href="/cart"
                    className="hover:text-voltra-cyan transition-colors"
                  >
                    Shopping Cart
                  </LocalizedClientLink>
                </li>
              </ul>
            </div>

            {/* Col 3: About VOLTRA */}
            <div className="flex flex-col gap-3">
              <h3 className="font-display text-xs font-semibold uppercase tracking-[0.08em] text-white">
                About VOLTRA
              </h3>
              <ul className="flex flex-col gap-2 text-xs text-slate-300">
                <li>
                  <LocalizedClientLink
                    href="/about"
                    className="hover:text-voltra-cyan transition-colors"
                  >
                    About Us
                  </LocalizedClientLink>
                </li>
                <li>
                  <LocalizedClientLink
                    href="/business"
                    className="hover:text-voltra-cyan transition-colors"
                  >
                    VOLTRA Business
                  </LocalizedClientLink>
                </li>
                <li>
                  <LocalizedClientLink
                    href="/careers"
                    className="hover:text-voltra-cyan transition-colors"
                  >
                    Careers
                  </LocalizedClientLink>
                </li>
                <li>
                  <LocalizedClientLink
                    href="/business#affiliates"
                    className="hover:text-voltra-cyan transition-colors"
                  >
                    Affiliate Partners
                  </LocalizedClientLink>
                </li>
                <li>
                  <LocalizedClientLink
                    href="/blog"
                    className="hover:text-voltra-cyan transition-colors"
                  >
                    VOLTRA Tech Blog
                  </LocalizedClientLink>
                </li>
                <li>
                  <LocalizedClientLink
                    href="/guides"
                    className="hover:text-voltra-cyan transition-colors"
                  >
                    Hardware Buying Guides
                  </LocalizedClientLink>
                </li>
              </ul>
            </div>

            {/* Col 4: Products */}
            <div className="flex flex-col gap-3">
              <h3 className="font-display text-xs font-semibold uppercase tracking-[0.08em] text-white">
                Products
              </h3>
              <ul className="flex flex-col gap-2 text-xs text-slate-300">
                <li>
                  <LocalizedClientLink
                    href="/pc-builder"
                    className="hover:text-voltra-cyan transition-colors"
                  >
                    Custom PC Builder
                  </LocalizedClientLink>
                </li>
                <li>
                  <LocalizedClientLink
                    href="/deals"
                    className="hover:text-voltra-cyan transition-colors"
                  >
                    Deals &amp; Promotions
                  </LocalizedClientLink>
                </li>
                <li>
                  <LocalizedClientLink
                    href="/brands"
                    className="hover:text-voltra-cyan transition-colors"
                  >
                    All Brands &amp; Stores
                  </LocalizedClientLink>
                </li>
                <li>
                  <LocalizedClientLink
                    href="/store"
                    className="hover:text-voltra-cyan transition-colors"
                  >
                    All Hardware
                  </LocalizedClientLink>
                </li>
                {topCategories.map((cat) => (
                  <li key={cat.id}>
                    <LocalizedClientLink
                      href={`/categories/${cat.handle}`}
                      className="hover:text-voltra-cyan transition-colors"
                    >
                      {cat.name}
                    </LocalizedClientLink>
                  </li>
                ))}
              </ul>
            </div>

            {/* Col 5: Deal Alerts & Socials */}
            <div className="col-span-2 sm:col-span-3 large:col-span-1 flex flex-col gap-3">
              <h3 className="font-display text-xs font-semibold uppercase tracking-[0.08em] text-white">
                Deal Alerts
              </h3>
              <p className="text-xs text-slate-400">
                Get Flash Deal drops, Combo vouchers &amp; new GPU restocks.
              </p>
              <NewsletterForm />

              <div className="pt-2">
                <span className="sr-only">Follow VOLTRA</span>
                <ul className="flex items-center gap-2">
                  {SOCIAL_CHANNELS.map(({ network, label }) => (
                    <li key={network}>
                      <LocalizedClientLink
                        href={`/contact?channel=${network}`}
                        aria-label={`${label} (Local Dev Demo)`}
                        title={label}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-control border border-voltra-cyan/30 bg-voltra-elevated text-voltra-cyan transition-all hover:border-voltra-cyan hover:shadow-cyan-glow focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-voltra-cyan"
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
          className="flex flex-col small:flex-row items-start small:items-center justify-between gap-4 py-6 border-b border-white/10"
          data-testid="footer-payment-badges"
        >
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="font-display text-xs font-semibold uppercase tracking-[0.08em] text-slate-300 mr-1">
              Supported Checkout Options
            </span>
            <ul className="flex flex-wrap items-center gap-2" aria-label="Supported payment methods">
              {PAYMENT_BADGES.map((badge) => (
                <li key={badge.id}>
                  <span
                    role="img"
                    aria-label={badge.label}
                    title={`${badge.label} (Supported once Stripe keys are configured)`}
                    className="inline-flex h-8 min-w-[54px] items-center justify-center rounded-control border border-white/15 bg-voltra-elevated px-2.5"
                  >
                    <PaymentBrandMark id={badge.id} className="h-4 w-auto" />
                  </span>
                </li>
              ))}
            </ul>
          </div>
          <p className="text-xs text-slate-400 max-w-md small:text-right leading-relaxed">
            Pay by Invoice active for sandbox &amp; B2B checkout · Stripe card
            payments activate automatically once keys are loaded in Secrets
            Manager
          </p>
        </div>

        {/* Legal & Bottom Copyright Row */}
        <div className="flex flex-col small:flex-row items-start small:items-center justify-between gap-4 pt-6 text-xs text-slate-400">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span>
              © {new Date().getFullYear()} VOLTRA Australia Pty Ltd.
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
            <span>All prices include 10% GST where applicable</span>
            <span aria-hidden="true" className="text-slate-600">
              ·
            </span>
            <LocalizedClientLink
              href="/privacy"
              className="hover:text-voltra-cyan transition-colors"
            >
              Privacy Policy
            </LocalizedClientLink>
            <LocalizedClientLink
              href="/terms"
              className="hover:text-voltra-cyan transition-colors"
            >
              Terms &amp; Conditions
            </LocalizedClientLink>
          </div>
          <div className="text-slate-300">
            <VoltraFooterBadge />
          </div>
        </div>
      </div>
    </footer>
  )
}
