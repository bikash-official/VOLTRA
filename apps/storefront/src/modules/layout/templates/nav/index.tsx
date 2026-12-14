import { listCategories } from "@/lib/data/categories"
import { SEARCH_PRICE_CURRENCIES } from "@/lib/search-client"
import LocalizedClientLink from "@/modules/common/components/localized-client-link"
import LogoIcon from "@/modules/common/icons/logo"
import { MegaMenuWrapper } from "@/modules/layout/components/mega-menu"
import { NavShell } from "@/modules/layout/components/nav-shell"
import NavSessionActions from "@/modules/layout/components/nav-session-actions"
import Search from "@/modules/layout/components/search"
import SkeletonMegaMenu from "@/modules/skeletons/components/skeleton-mega-menu"
import { Suspense } from "react"

export async function NavigationHeader({
  currencyCode = SEARCH_PRICE_CURRENCIES[0],
}: {
  currencyCode?: string
}) {
  const categories = await listCategories({
    fields: "id,name,handle,parent_category_id",
  }).catch(() => [])

  return (
    <NavShell>
      <header className="content-container h-full flex items-center justify-between gap-2 small:gap-4">
        <div className="flex items-center gap-2.5 small:gap-6 min-w-0">
          <Suspense fallback={<SkeletonMegaMenu />}>
            <div className="small:order-2 flex items-center">
              <MegaMenuWrapper />
            </div>
          </Suspense>

          <LocalizedClientLink
            className="small:order-1 flex items-center gap-2.5 w-fit shrink-0 rounded-control focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-voltra-cyan"
            href="/"
            aria-label="VOLTRA Home"
            data-testid="nav-brand-logo"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/voltra-logo.svg"
              alt="VOLTRA"
              width={136}
              height={24}
              className="h-6 mobile:h-7 w-auto drop-shadow-[0_0_12px_rgba(0,229,255,0.35)]"
            />
            <span className="sr-only">VOLTRA</span>
          </LocalizedClientLink>
        </div>

        <div className="flex items-center gap-1.5 small:gap-2.5 shrink-0">
          <Search currencyCode={currencyCode} categories={categories} />

          <div
            className="hidden tablet:block h-5 w-px bg-white/15 mx-0.5"
            aria-hidden="true"
          />

          <NavSessionActions />
        </div>
      </header>
    </NavShell>
  )
}
