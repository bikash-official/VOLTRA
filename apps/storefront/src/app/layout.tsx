import { MotionProvider } from "@/lib/motion"
import { getBaseURL } from "@/lib/util/env"
import { Toaster } from "@medusajs/ui"
import { Analytics } from "@vercel/analytics/next"
import { GeistMono } from "geist/font/mono"
import { GeistSans } from "geist/font/sans"
import { Metadata } from "next"
import "@/styles/globals.css"

export const metadata: Metadata = {
  metadataBase: new URL(getBaseURL()),
  title: {
    default: "CoreWave Commerce | Computer Hardware & Electronics Australia",
    template: "%s | CoreWave Commerce",
  },
  description:
    "Technology. Performance. Possibility. Australian computer hardware, gaming PCs, custom PC builder, and B2B technology procurement.",
  manifest: "/manifest.webmanifest",
  icons: {
    icon: [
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
      className={`${GeistSans.variable} ${GeistMono.variable}`}
    >
      <head>
        <link rel="ucp" href="/.well-known/ucp" />
      </head>
      <body className="font-sans bg-surface-page text-corewave-graphite antialiased">
        <MotionProvider>
          <main className="relative min-h-screen">{props.children}</main>
          <Toaster className="z-[99999]" position="bottom-left" />
          {isVercelRuntime ? <Analytics /> : null}
        </MotionProvider>
      </body>
    </html>
  )
}
