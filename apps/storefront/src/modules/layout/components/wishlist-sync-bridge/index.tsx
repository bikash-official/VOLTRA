"use client"

import { useSession } from "@/lib/context/session-context"
import { syncWishlistForCustomer } from "@/lib/context/wishlist-store"
import { useEffect } from "react"

export default function WishlistSyncBridge() {
  const { customer } = useSession()

  useEffect(() => {
    void syncWishlistForCustomer(customer?.id ?? null)
  }, [customer?.id])

  return null
}
