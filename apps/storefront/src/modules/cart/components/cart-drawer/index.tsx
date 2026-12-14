"use client"

import { useCart } from "@/lib/context/cart-context"
import { checkSpendingLimit } from "@/lib/util/check-spending-limit"
import { convertToLocale } from "@/lib/util/money"
import ShoppingBag from "@/modules/common/icons/shopping-bag"
import { B2BCustomer } from "@/types"
import { StoreFreeShippingPrice } from "@/types/shipping-option/http"
import dynamic from "next/dynamic"
import { usePathname } from "next/navigation"
import { useEffect, useMemo, useRef, useState } from "react"

const CartDrawerPanel = dynamic(() => import("./cart-drawer-panel"), {
  ssr: false,
})

type CartDrawerProps = {
  customer: B2BCustomer | null
  freeShippingPrices: StoreFreeShippingPrice[]
}

const CartDrawer = ({
  customer,
  freeShippingPrices,
}: CartDrawerProps) => {
  const [activeTimer, setActiveTimer] = useState<NodeJS.Timeout | undefined>(
    undefined
  )
  const [isOpen, setIsOpen] = useState(false)
  const [hasOpened, setHasOpened] = useState(false)

  const open = () => {
    setHasOpened(true)
    setIsOpen(true)
  }
  const close = () => {
    cancelTimer()
    setIsOpen(false)
  }

  const { cart } = useCart()

  const items = cart?.items || []
  const totalItems =
    items?.reduce((acc, item) => acc + item.quantity, 0) || 0

  const subtotal = useMemo(() => cart?.item_subtotal ?? 0, [cart])
  const taxTotal = useMemo(() => cart?.tax_total ?? 0, [cart])
  const total = useMemo(() => cart?.total ?? 0, [cart])

  const spendLimitExceeded = useMemo(
    () => checkSpendingLimit(cart, customer),
    [cart, customer]
  )

  const itemRef = useRef<number>(totalItems || 0)

  const timedOpen = () => {
    if (isOpen) return
    open()
    const timer = setTimeout(close, 5000)
    setActiveTimer(timer)
  }

  useEffect(() => {
    return () => {
      if (activeTimer) {
        clearTimeout(activeTimer)
      }
    }
  }, [activeTimer])

  const pathname = usePathname()

  const cancelTimer = () => {
    if (activeTimer) {
      clearTimeout(activeTimer)
    }
  }

  useEffect(() => {
    if (
      itemRef.current !== totalItems &&
      !pathname.includes("/cart") &&
      !pathname.includes("/account")
    ) {
      itemRef.current = totalItems
      timedOpen()
      return
    }
    itemRef.current = totalItems
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [totalItems, pathname])

  useEffect(() => {
    cancelTimer()
    close()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname])

  useEffect(() => {
    if (!isOpen) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") close()
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [isOpen])

  return (
    <>
      <button
        type="button"
        onClick={open}
        aria-expanded={isOpen}
        data-testid="nav-cart-link"
        className="relative inline-flex h-9 w-fit items-center justify-center gap-x-1.5 rounded-control border border-voltra-cyan/60 bg-voltra-card px-2.5 small:px-3 text-sm font-medium text-white shadow-[0_0_16px_rgba(0,229,255,0.22)] hover:border-voltra-cyan hover:shadow-cyan-glow active:scale-[0.98] transition-[background-color,border-color,box-shadow,transform] duration-micro focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-voltra-cyan focus-visible:ring-offset-1 focus-visible:ring-offset-voltra-black"
      >
        <ShoppingBag fill="#00E5FF" />
        <span className="sr-only">Shopping </span>
        <span className="sr-only small:not-sr-only tabular-nums text-xs font-semibold">
          {cart && items.length > 0
            ? convertToLocale({
                amount: subtotal,
                currency_code: cart.currency_code,
              })
            : "Cart"}
        </span>
        <span className="inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-voltra-cyan px-1.5 font-mono text-[11px] font-bold text-voltra-black tabular-nums">
          {totalItems}
          <span className="sr-only"> items</span>
        </span>
      </button>

      {hasOpened && (
        <CartDrawerPanel
          isOpen={isOpen}
          close={close}
          cancelTimer={cancelTimer}
          cart={cart}
          customer={customer}
          freeShippingPrices={freeShippingPrices}
          totalItems={totalItems}
          subtotal={subtotal}
          taxTotal={taxTotal}
          total={total}
          spendLimitExceeded={spendLimitExceeded}
        />
      )}
    </>
  )
}

export default CartDrawer
