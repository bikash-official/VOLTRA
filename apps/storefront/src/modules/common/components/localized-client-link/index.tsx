"use client"

import Link from "next/link"
import { useParams, useRouter } from "next/navigation"
import React, { useCallback } from "react"

/**
 * Client navigation link that preserves the active storefront country prefix
 * (`au` default, never `app`) and warms dynamic routes on hover/focus.
 */
const LocalizedClientLink = ({
  children,
  href,
  prefetch,
  onMouseEnter,
  onFocus,
  ...props
}: {
  children?: React.ReactNode
  href: string
  prefetch?: boolean | null
  className?: string
  onClick?: () => void
  onMouseEnter?: React.MouseEventHandler<HTMLAnchorElement>
  onFocus?: React.FocusEventHandler<HTMLAnchorElement>
  passHref?: true
  [x: string]: any
}) => {
  const { countryCode } = useParams()
  const router = useRouter()
  const activeCountry =
    typeof countryCode === "string" &&
    countryCode &&
    countryCode.toLowerCase() !== "app"
      ? countryCode
      : "au"
  const normalizedHref =
    href === "/"
      ? `/${activeCountry}`
      : `/${activeCountry}${href.startsWith("/") ? href : `/${href}`}`

  const handlePrefetch = useCallback(() => {
    if (prefetch !== false) {
      router.prefetch(normalizedHref)
    }
  }, [prefetch, router, normalizedHref])

  return (
    <Link
      href={normalizedHref}
      prefetch={prefetch}
      onMouseEnter={(e) => {
        handlePrefetch()
        onMouseEnter?.(e)
      }}
      onFocus={(e) => {
        handlePrefetch()
        onFocus?.(e)
      }}
      {...props}
    >
      {children}
    </Link>
  )
}

export default LocalizedClientLink
