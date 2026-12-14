"use client"

import { VT_EASE_EXPO } from "@/lib/motion"
import { PRODUCT_INDEX_NAME, searchClient } from "@/lib/search-client"
import { HttpTypes } from "@medusajs/types"
import type { SearchClient } from "instantsearch.js"
import { AnimatePresence, m, useReducedMotion } from "motion/react"
import { Configure, InstantSearch } from "react-instantsearch"

import SearchPanel from "./panel"

const HITS_PER_PAGE = 8

export default function SearchModal({
  isOpen,
  currencyCode,
  categories = [],
  onClose,
}: {
  isOpen: boolean
  currencyCode: string
  categories?: HttpTypes.StoreProductCategory[]
  onClose: () => void
}) {
  const shouldReduceMotion = useReducedMotion()

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Instant hardware search"
          className="fixed inset-0 z-50 flex items-start justify-center p-3 small:p-8 small:pt-16"
          data-testid="search-drawer"
        >
          <m.div
            key="search-backdrop"
            initial={shouldReduceMotion ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={shouldReduceMotion ? undefined : { opacity: 0 }}
            transition={{ duration: 0.16, ease: VT_EASE_EXPO }}
            onClick={onClose}
            className="fixed inset-0 bg-surface-glass-dark backdrop-blur-sm"
          />

          <m.div
            key="search-modal"
            initial={
              shouldReduceMotion ? false : { opacity: 0, y: -12, scale: 0.98 }
            }
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={
              shouldReduceMotion ? undefined : { opacity: 0, y: -8, scale: 0.98 }
            }
            transition={{ duration: 0.2, ease: VT_EASE_EXPO }}
            className="relative z-10 w-full max-w-2xl rounded-card border border-border-subtle bg-surface-page shadow-2xl overflow-hidden"
          >
            <InstantSearch
              indexName={PRODUCT_INDEX_NAME}
              searchClient={searchClient as unknown as SearchClient}
              future={{ preserveSharedStateOnUnmount: true }}
            >
              <Configure hitsPerPage={HITS_PER_PAGE} />
              <SearchPanel
                currencyCode={currencyCode}
                categories={categories}
                onNavigate={onClose}
                onClose={onClose}
              />
            </InstantSearch>
          </m.div>
        </div>
      )}
    </AnimatePresence>
  )
}
