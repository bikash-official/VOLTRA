import LocalizedClientLink from "@/modules/common/components/localized-client-link"
import ShoppingBag from "@/modules/common/icons/shopping-bag"
import { ArrowRight } from "@medusajs/icons"
import { Heading, Text } from "@medusajs/ui"

const EmptyCartMessage = ({ onAction }: { onAction?: () => void }) => {
  return (
    <div
      className="py-16 px-6 flex flex-col justify-center items-center text-center rounded-card border border-border-subtle bg-surface-page shadow-card-rest max-w-xl mx-auto"
      data-testid="empty-cart-message"
    >
      <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-voltra-cyan-soft text-voltra-cyan-text border border-voltra-cyan-text/20">
        <ShoppingBag fill="currentColor" />
      </div>
      <Heading
        level="h1"
        className="text-heading-md font-bold text-voltra-dark"
      >
        Your VOLTRA cart is empty
      </Heading>
      <Text className="text-sm text-neutral-600 mt-2 mb-6 max-w-md leading-relaxed">
        Add CPUs, graphics cards, memory kits, displays, or prebuilt systems
        from the AU catalogue to begin checkout or request a B2B quote.
      </Text>
      <LocalizedClientLink
        href="/store"
        onClick={onAction}
        className="inline-flex h-11 items-center gap-2 rounded-control bg-voltra-cyan hover:bg-voltra-cyan-hover px-6 text-sm font-semibold text-voltra-black transition-colors duration-micro focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
      >
        <span>Start Shopping</span>
        <ArrowRight />
      </LocalizedClientLink>
    </div>
  )
}

export default EmptyCartMessage
