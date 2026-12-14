import { PageTransition } from "@/lib/motion"
import WishlistClient from "@/modules/content/components/wishlist-client"
import { Metadata } from "next"

export const dynamic = "force-dynamic"

export const metadata: Metadata = {
  title: "Saved Wishlist | CoreWave Commerce Australia",
  description:
    "View and manage your saved computer hardware and PC components on CoreWave Commerce Australia.",
}

export default async function WishlistPage(props: {
  params: Promise<{ countryCode: string }>
}) {
  const { countryCode } = await props.params

  return (
    <PageTransition className="bg-surface-subtle min-h-[75vh] py-10 small:py-14">
      <div className="content-container flex flex-col gap-6">
        <div>
          <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-corewave-blue">
            Saved Builds &amp; Components
          </span>
          <h1 className="mt-1.5 text-2xl small:text-3xl font-bold text-corewave-graphite">
            Your Wishlist
          </h1>
          <p className="mt-1.5 text-sm text-text-secondary">
            Save hardware across your CoreWave account or share a custom parts
            list via direct link or email.
          </p>
        </div>

        <WishlistClient countryCode={countryCode} />
      </div>
    </PageTransition>
  )
}
