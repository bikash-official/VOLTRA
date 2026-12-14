import { MotionProvider } from "@/lib/motion"
import { getBaseURL } from "@/lib/util/env"
import { Toaster } from "@medusajs/ui"
import { Analytics } from "@vercel/analytics/next"
import { GeistMono } from "geist/font/mono"
import { GeistSans } from "geist/font/sans"
import { Metadata } from "next"
import { Space_Grotesk } from "next/font/google"
import { Suspense } from "react"
import { NavigationProgress } from "@/modules/common/components/navigation-progress"
import "@/styles/globals.css"

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-voltra-display",
  display: "swap",
})

export const metadata: Metadata = {
  metadataBase: new URL(getBaseURL()),
  title: {
    default: "VOLTRA | Gaming Hardware, Custom PCs & Electronics Australia",
    template: "%s | VOLTRA",
  },
  description:
    "BUILD. PLAY. DOMINATE. Technology. Performance. Possibility. Australian computer hardware, gaming systems, custom PC builder, and B2B procurement.",
  manifest: "/manifest.webmanifest",
  icons: {
    icon: [
      { url: "/voltra-icon.svg", type: "image/svg+xml" },
      { url: "/favicon.svg", type: "image/svg+xml" },
      { url: "/favicon.ico", sizes: "any" },
      { url: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: "/icon-192.png", sizes: "192x192", type: "image/png" }],
  },
}

const isVercelRuntime = Boolean(
  process.env.NEXT_PUBLIC_VERCEL_ENV || process.env.VERCEL
)

export default function RootLayout(props: { children: React.ReactNode }) {
  return (
    <html
      lang="en-AU"
      data-mode="light"
      className={`${GeistSans.variable} ${GeistMono.variable} ${spaceGrotesk.variable}`}
    >
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link rel="ucp" href="/.well-known/ucp" />
      </head>
      <body className="font-sans bg-surface-page text-voltra-dark leading-[1.6] antialiased">
        <MotionProvider>
          <Suspense fallback={null}>
            <NavigationProgress />
          </Suspense>
          <main className="relative min-h-screen">{props.children}</main>
          <Toaster className="z-[99999]" position="bottom-left" />
          {isVercelRuntime ? <Analytics /> : null}
        </MotionProvider>
      </body>
    </html>
  )
}
