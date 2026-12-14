"use client"

import { useSession } from "@/lib/context/session-context"
import { useWishlist } from "@/lib/context/wishlist-store"
import AccountButton from "@/modules/account/components/account-button"
import CartButton from "@/modules/cart/components/cart-button"
import LocalizedClientLink from "@/modules/common/components/localized-client-link"
import FilePlus from "@/modules/common/icons/file-plus"
import { RequestQuoteConfirmation } from "@/modules/quotes/components/request-quote-confirmation"
import { RequestQuotePrompt } from "@/modules/quotes/components/request-quote-prompt"

const QuoteButton = () => (
  <button
    type="button"
    aria-label="Request a business quote"
    className="inline-flex h-9 items-center gap-1.5 rounded-control px-2.5 text-sm font-medium text-slate-200 hover:bg-white/10 hover:text-voltra-cyan active:scale-[0.98] transition-[background-color,color,transform] duration-micro focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-voltra-cyan"
  >
    <FilePlus />
    <span className="hidden small:inline-block">Quote</span>
  </button>
)

export default function NavSessionActions() {
  const { customer, cart } = useSession()
  const { wishlistIds } = useWishlist()

  return (
    <>
      {customer && cart?.items && cart.items.length > 0 ? (
        <RequestQuoteConfirmation>
          <QuoteButton />
        </RequestQuoteConfirmation>
      ) : (
        <RequestQuotePrompt>
          <QuoteButton />
        </RequestQuotePrompt>
      )}

      <LocalizedClientLink
        href="/wishlist"
        aria-label={`Wishlist (${wishlistIds.length} saved)`}
        data-testid="nav-wishlist-link"
        className="relative inline-flex h-9 items-center gap-1.5 rounded-control px-2.5 text-sm font-medium text-slate-200 hover:bg-white/10 hover:text-voltra-cyan transition-colors duration-micro focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-voltra-cyan"
      >
        <svg
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill={wishlistIds.length > 0 ? "currentColor" : "none"}
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
          className={wishlistIds.length > 0 ? "text-rose-500" : undefined}
        >
          <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
        </svg>
        <span className="hidden large:inline-block">Wishlist</span>
        {wishlistIds.length > 0 && (
          <span
            data-testid="nav-wishlist-count"
            className="inline-flex h-4 min-w-[16px] items-center justify-center rounded-full bg-voltra-cyan px-1 font-mono text-[10px] font-bold text-voltra-black tabular-nums"
          >
            {wishlistIds.length}
          </span>
        )}
      </LocalizedClientLink>

      <AccountButton customer={customer} />

      <CartButton />
    </>
  )
}
