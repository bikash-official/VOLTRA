import { SessionProvider } from "@/lib/context/session-context"
import { getStoreAnnouncements } from "@/lib/data/merchandising"
import { getRegion } from "@/lib/data/regions"
import { retrieveSession } from "@/lib/data/session"
import { getBaseURL } from "@/lib/util/env"
import AnnouncementBar from "@/modules/layout/components/announcement-bar"
import LiveChatMount from "@/modules/layout/components/live-chat-widget/live-chat-mount"
import QuickLinkStrip from "@/modules/layout/components/quick-link-strip"
import WishlistSyncBridge from "@/modules/layout/components/wishlist-sync-bridge"
import {
  SessionCartMismatchBanner,
  SessionFreeShippingNudge,
} from "@/modules/layout/components/session-banners"
import Footer from "@/modules/layout/templates/footer"
import { NavigationHeader } from "@/modules/layout/templates/nav"
import { Metadata } from "next"

export const dynamic = "force-dynamic"

export const metadata: Metadata = {
  metadataBase: new URL(getBaseURL()),
}

export default async function PageLayout(props: {
  children: React.ReactNode
  params: Promise<{ countryCode: string }>
}) {
  const { countryCode } = await props.params
  const [session, region, announcements] = await Promise.all([
    retrieveSession(),
    getRegion(countryCode),
    getStoreAnnouncements().catch(() => []),
  ])

  return (
    <SessionProvider session={session}>
      <WishlistSyncBridge />
      <NavigationHeader
        countryCode={countryCode}
        currencyCode={region?.currency_code}
      />
      <QuickLinkStrip />
      <AnnouncementBar
        currencyCode={region?.currency_code?.toUpperCase() || "AUD"}
        initialAnnouncements={announcements}
      />

      <SessionCartMismatchBanner />

      {props.children}

      <Footer countryCode={countryCode} />

      <SessionFreeShippingNudge />
      <LiveChatMount />
    </SessionProvider>
  )
}
