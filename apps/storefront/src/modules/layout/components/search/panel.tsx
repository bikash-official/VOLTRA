"use client"

import { useIntersection } from "@/lib/hooks/use-in-view"
import useSearchSettled from "@/lib/hooks/use-search-settled"
import LocalizedClientLink from "@/modules/common/components/localized-client-link"
import Spinner from "@/modules/common/icons/spinner"
import { ArrowRight, Clock, MagnifyingGlass, XMark } from "@medusajs/icons"
import { HttpTypes } from "@medusajs/types"
import { clx, Text } from "@medusajs/ui"
import { useParams, useRouter } from "next/navigation"
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react"
import {
  useInfiniteHits,
  useInstantSearch,
  useSearchBox,
} from "react-instantsearch"

import SearchHit, { ProductHit } from "./hit"
import { getSuggestedCategories, useRecentSearches } from "./recent-searches"

const DEBOUNCE_MS = 300

type NavAction =
  | { kind: "hit"; id: string; href: string }
  | { kind: "category"; id: string; href: string }

const SearchPanel = ({
  currencyCode,
  categories = [],
  onNavigate,
  onClose,
}: {
  currencyCode: string
  categories?: HttpTypes.StoreProductCategory[]
  onNavigate: () => void
  onClose: () => void
}) => {
  const router = useRouter()
  const { countryCode } = useParams<{ countryCode?: string }>()
  const cc = countryCode || "au"

  const timer = useRef<number | undefined>(undefined)

  const queryHook = useCallback(
    (nextQuery: string, search: (value: string) => void) => {
      window.clearTimeout(timer.current)
      timer.current = window.setTimeout(() => search(nextQuery), DEBOUNCE_MS)
    },
    []
  )

  const { query, refine } = useSearchBox({ queryHook })
  const { items, isLastPage, showMore } = useInfiniteHits<ProductHit>()
  const { status, error, results } = useInstantSearch()
  const { isSettled } = useSearchSettled()
  const { recentSearches, addRecentSearch, clearRecentSearches } =
    useRecentSearches()

  const [inputValue, setInputValue] = useState(query)
  const [highlightedIndex, setHighlightedIndex] = useState<number>(-1)

  useEffect(() => () => window.clearTimeout(timer.current), [])

  const sentinelRef = useRef<HTMLDivElement>(null)
  const sentinelInView = useIntersection(sentinelRef, "200px")

  useEffect(() => {
    if (sentinelInView && !isLastPage && isSettled) {
      showMore()
    }
  }, [sentinelInView, isLastPage, isSettled, showMore])

  const hasInput = Boolean(inputValue.trim())
  const isPending = inputValue.trim() !== query.trim()
  const hasResults =
    Boolean(query.trim()) &&
    (results?.query ?? "").trim() === query.trim() &&
    items.length > 0
  const errorStatus = (error as unknown as { status?: number } | undefined)
    ?.status

  const suggestedCategories = useMemo(
    () => getSuggestedCategories(inputValue, categories),
    [inputValue, categories]
  )

  const keyboardActions = useMemo<NavAction[]>(() => {
    const actions: NavAction[] = []
    if (hasResults) {
      for (const hit of items) {
        if (hit.handle) {
          actions.push({
            kind: "hit",
            id: `search-hit-${hit.objectID}`,
            href: `/${cc}/products/${hit.handle}`,
          })
        }
      }
    }
    for (const cat of suggestedCategories) {
      if (cat.handle) {
        actions.push({
          kind: "category",
          id: `search-cat-${cat.id}`,
          href: `/${cc}/categories/${cat.handle}`,
        })
      }
    }
    return actions
  }, [hasResults, items, suggestedCategories, cc])

  const clampedActiveIndex =
    highlightedIndex >= keyboardActions.length
      ? -1
      : highlightedIndex

  const triggerQuery = (term: string) => {
    setInputValue(term)
    refine(term)
    setHighlightedIndex(-1)
  }

  const handleNavigateTarget = (href?: string) => {
    if (inputValue.trim()) {
      addRecentSearch(inputValue.trim())
    }
    onNavigate()
    if (href) {
      router.push(href)
    }
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown") {
      if (keyboardActions.length === 0) return
      e.preventDefault()
      setHighlightedIndex((prev) =>
        prev < keyboardActions.length - 1 ? prev + 1 : 0
      )
      return
    }

    if (e.key === "ArrowUp") {
      if (keyboardActions.length === 0) return
      e.preventDefault()
      setHighlightedIndex((prev) =>
        prev > 0 ? prev - 1 : keyboardActions.length - 1
      )
      return
    }

    if (e.key === "Enter") {
      e.preventDefault()
      if (
        clampedActiveIndex >= 0 &&
        keyboardActions[clampedActiveIndex]
      ) {
        handleNavigateTarget(keyboardActions[clampedActiveIndex].href)
        return
      }
      if (inputValue.trim()) {
        addRecentSearch(inputValue.trim())
        onNavigate()
        router.push(`/${cc}/search?q=${encodeURIComponent(inputValue.trim())}`)
      }
    }
  }

  const activeDescendantId =
    clampedActiveIndex >= 0 && keyboardActions[clampedActiveIndex]
      ? keyboardActions[clampedActiveIndex].id
      : undefined

  return (
    <div className="flex flex-col max-h-[82vh] overflow-hidden bg-voltra-dark text-white">
      {/* Top Search Bar */}
      <div className="flex items-center gap-3 border-b border-white/10 px-4 small:px-5">
        <MagnifyingGlass className="shrink-0 w-5 h-5 text-voltra-cyan" />
        <input
          type="search"
          role="combobox"
          aria-expanded="true"
          aria-controls="instant-search-listbox"
          aria-activedescendant={activeDescendantId}
          aria-label="Search VOLTRA hardware catalogue"
          value={inputValue}
          onChange={(event) => {
            setInputValue(event.target.value)
            setHighlightedIndex(-1)
            refine(event.target.value)
          }}
          onKeyDown={handleKeyDown}
          placeholder="Search CPUs, GPUs (e.g. RTX), RAM, SKUs, MPNs..."
          autoFocus
          className="w-full bg-transparent py-4 text-sm small:text-base text-white outline-none placeholder:text-voltra-muted-dark"
          data-testid="search-input"
        />
        <div className="flex items-center gap-2 shrink-0">
          {hasInput && (
            <button
              type="button"
              onClick={() => triggerQuery("")}
              className="rounded-control px-2 py-1 text-xs font-medium text-voltra-muted-dark hover:text-voltra-cyan focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-voltra-cyan"
            >
              Clear
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label="Close search overlay"
            className="inline-flex h-8 w-8 items-center justify-center rounded-control border border-white/15 text-slate-300 hover:border-voltra-cyan hover:text-voltra-cyan hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-voltra-cyan"
          >
            <XMark className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Scrollable Results, Categories & Recent Searches */}
      <div className="flex-1 overflow-y-auto p-4 small:p-5 flex flex-col gap-5">
        {/* Recent Searches */}
        {recentSearches.length > 0 && (
          <div>
            <div className="flex items-center justify-between mb-2">
              <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-voltra-muted-dark font-semibold flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-voltra-cyan" aria-hidden="true" />
                <span>Recent Searches</span>
              </p>
              <button
                type="button"
                onClick={clearRecentSearches}
                className="text-[11px] font-medium text-voltra-muted-dark hover:text-status-oos-bright rounded px-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-voltra-cyan"
              >
                Clear
              </button>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {recentSearches.map((term) => (
                <button
                  key={term}
                  type="button"
                  onClick={() => triggerQuery(term)}
                  className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-voltra-elevated hover:border-voltra-cyan hover:text-voltra-cyan px-3 py-1 text-xs font-medium text-slate-200 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-voltra-cyan"
                >
                  {term}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Suggested Categories */}
        {suggestedCategories.length > 0 && (
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-voltra-muted-dark font-semibold mb-2">
              Suggested Categories
            </p>
            <div className="flex flex-wrap gap-2">
              {suggestedCategories.map((cat) => {
                const actionId = `search-cat-${cat.id}`
                const isActive = activeDescendantId === actionId
                return (
                  <LocalizedClientLink
                    key={cat.id}
                    id={actionId}
                    href={`/categories/${cat.handle}`}
                    onClick={() => handleNavigateTarget()}
                    className={clx(
                      "inline-flex items-center gap-1.5 rounded-control border px-3 py-1.5 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-voltra-cyan",
                      isActive
                        ? "border-voltra-cyan bg-voltra-cyan text-voltra-black"
                        : "border-white/15 bg-voltra-elevated text-slate-200 hover:border-voltra-cyan hover:text-voltra-cyan"
                    )}
                  >
                    <span>{cat.name}</span>
                    <ArrowRight className="w-3 h-3" aria-hidden="true" />
                  </LocalizedClientLink>
                )
              })}
            </div>
          </div>
        )}

        {/* Search Results Body */}
        {!hasInput ? (
          <div
            className="rounded-control border border-dashed border-white/15 bg-voltra-card p-6 text-center"
            data-testid="search-idle"
          >
            <p className="text-sm font-medium text-white">
              Search across CPUs, GPUs, Motherboards, RAM, Storage &amp; Systems
            </p>
            <p className="text-xs text-voltra-muted-dark mt-1">
              Use <kbd className="font-mono border border-white/20 rounded px-1">↑</kbd>{" "}
              <kbd className="font-mono border border-white/20 rounded px-1">↓</kbd> to
              navigate results and{" "}
              <kbd className="font-mono border border-white/20 rounded px-1">Enter</kbd> to
              open.
            </p>
          </div>
        ) : status === "error" ? (
          <div
            className="p-6 flex flex-col gap-y-1 text-center text-status-oos text-sm rounded-control bg-status-oos-bg"
            data-testid="search-error"
          >
            <Text className="font-semibold">
              Couldn&apos;t search products
              {errorStatus ? ` (${errorStatus})` : ""}
            </Text>
            {error?.message && (
              <Text className="text-xs break-words">{error.message}</Text>
            )}
          </div>
        ) : !hasResults && (isPending || !isSettled) ? (
          <div
            className="p-8 flex flex-col items-center justify-center gap-2 text-text-muted"
            data-testid="search-loading"
          >
            <Spinner />
            <span className="text-xs font-mono">Searching hardware...</span>
          </div>
        ) : !hasResults ? (
          <div
            className="rounded-control border border-white/10 bg-voltra-card p-7 text-center flex flex-col items-center gap-3"
            data-testid="search-no-results"
          >
            <p className="text-sm font-semibold text-white">
              No hardware found for &quot;{query}&quot;.
            </p>
            <p className="text-xs text-slate-300 max-w-md">
              Try checking your spelling, searching by SKU/MPN, or browse our
              hardware{" "}
              <LocalizedClientLink
                href="/store"
                onClick={onNavigate}
                className="font-semibold text-voltra-cyan underline hover:text-voltra-cyan-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-voltra-cyan rounded"
              >
                Categories
              </LocalizedClientLink>{" "}
              or launch the{" "}
              <LocalizedClientLink
                href="/pc-builder"
                onClick={onNavigate}
                className="font-semibold text-voltra-cyan hover:text-voltra-cyan-hover underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-voltra-cyan rounded"
              >
                Custom PC Builder
              </LocalizedClientLink>
              .
            </p>
          </div>
        ) : (
          <div className="flex flex-col gap-y-3">
            <div className="flex items-center justify-between">
              <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-voltra-muted-dark font-semibold">
                Top Results ({items.length})
              </p>
              <LocalizedClientLink
                href={`/search?q=${encodeURIComponent(query.trim())}`}
                onClick={() => handleNavigateTarget()}
                className="text-xs font-semibold text-voltra-cyan hover:text-voltra-cyan-hover inline-flex items-center gap-1 rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-voltra-cyan"
              >
                <span>View all results</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </LocalizedClientLink>
            </div>

            <ul
              id="instant-search-listbox"
              role="listbox"
              aria-label="Search results"
              className="flex flex-col gap-1"
              data-testid="search-results"
            >
              {items.map((hit) => {
                const actionId = `search-hit-${hit.objectID}`
                return (
                  <SearchHit
                    key={hit.objectID}
                    id={actionId}
                    hit={hit}
                    currencyCode={currencyCode}
                    isActive={activeDescendantId === actionId}
                    onNavigate={() => handleNavigateTarget()}
                  />
                )
              })}
            </ul>

            <div ref={sentinelRef} className="flex justify-center py-2">
              {!isLastPage && (isPending || !isSettled) && (
                <span className="text-text-muted">
                  <Spinner />
                </span>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Keyboard Shortcuts Footer */}
      <div className="hidden small:flex items-center justify-between border-t border-white/10 bg-voltra-black px-5 py-2.5 text-[11px] text-voltra-muted-dark font-mono">
        <span>Press Cmd/Ctrl + K or / anytime</span>
        <span>300ms debounced instant search</span>
      </div>
    </div>
  )
}

export default SearchPanel
