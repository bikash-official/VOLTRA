"use client"

import { MagnifyingGlass } from "@medusajs/icons"
import { HttpTypes } from "@medusajs/types"
import dynamic from "next/dynamic"
import Link from "next/link"
import { useParams, usePathname } from "next/navigation"
import { useEffect, useState } from "react"

const SearchModal = dynamic(() => import("./search-modal"), {
  ssr: false,
})

const Search = ({
  currencyCode,
  categories = [],
}: {
  currencyCode: string
  categories?: HttpTypes.StoreProductCategory[]
}) => {
  const [isOpen, setIsOpen] = useState(false)
  const pathname = usePathname()
  const { countryCode } = useParams<{ countryCode?: string }>()

  useEffect(() => {
    setIsOpen(false)
  }, [pathname])

  // Keyboard shortcuts: "/" or Cmd/Ctrl + K opens; Escape closes
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && isOpen) {
        event.preventDefault()
        setIsOpen(false)
        return
      }

      const target = event.target as HTMLElement | null
      const isTypingTarget =
        target?.tagName === "INPUT" ||
        target?.tagName === "TEXTAREA" ||
        target?.isContentEditable

      if (isTypingTarget) {
        return
      }

      if (
        (event.key.toLowerCase() === "k" &&
          (event.metaKey || event.ctrlKey)) ||
        event.key === "/"
      ) {
        event.preventDefault()
        setIsOpen(true)
      }
    }

    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [isOpen])

  return (
    <>
      <Link
        href={`/${countryCode || "au"}/search`}
        onClick={(event) => {
          event.preventDefault()
          setIsOpen(true)
        }}
        title="Search hardware products (/ or Ctrl+K)"
        className="group inline-flex h-9 w-9 tablet:w-48 medium:w-64 items-center justify-center tablet:justify-between rounded-control border border-border-subtle bg-surface-muted/80 tablet:px-3 text-sm text-neutral-600 hover:border-corewave-blue/60 hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-corewave-blue transition-colors duration-micro"
        data-testid="nav-search-button"
      >
        <span className="flex items-center gap-2 min-w-0">
          <MagnifyingGlass className="shrink-0 text-neutral-500 group-hover:text-corewave-blue transition-colors duration-micro" />
          <span className="sr-only tablet:not-sr-only truncate text-xs text-neutral-500">
            Search GPUs, CPUs, SKUs...
          </span>
        </span>
        <kbd
          aria-hidden="true"
          className="hidden medium:inline-flex items-center rounded border border-border-strong bg-white px-1.5 py-0.5 font-mono text-[10px] text-neutral-500"
        >
          Ctrl+K
        </kbd>
      </Link>

      {isOpen && (
        <SearchModal
          isOpen={isOpen}
          currencyCode={currencyCode}
          categories={categories}
          onClose={() => setIsOpen(false)}
        />
      )}
    </>
  )
}

export default Search
